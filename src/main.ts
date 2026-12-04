import * as core from '@actions/core'
import * as github from '@actions/github'
import {
  DeploymentMode,
  formatTime,
  getArm64SmokeBaseTag,
  getArm64SmokeServer,
  getBranchByHead,
  getBranchByTag,
  getDeployServer,
  getEnvPathByBranch,
  getEnvValueByBranch,
  getTagUrl,
  isArm64SmokeTag,
  resolveProdEnvBranchFromReleaseTag
} from './utils'
import {pushBranchToTagCommit, resolveBranchFromTopTag} from './topTagPush'

import axios from 'axios'
// debug is only output if you set the secret `ACTIONS_STEP_DEBUG` to true
const ref = github.context.ref
const pushPayload: any = github.context.payload

async function run(): Promise<void> {
  try {
    const topRepository: string = core.getInput('repository')
    const githubToken: string = core.getInput('githubToken')
    const topTagName: string = core.getInput('tagName')
    const teamsWebhook: string = core.getInput('teamsUrl')
    const type: string = core.getInput('type')
    const remoteHost: string = core.getInput('remoteHost')
    const extra: string = core.getInput('extra')
    const allowArm64Smoke = core.getInput('arm64Smoke') === 'true'

    if (type === 'stringify') {
        // tagName wins over the ref. 部署方用 branch 做镜像 tag、checkout 的 ref
        // 和读 release notes 的目标，所以传了 tagName 就必须用它。PROD 现在由
        // repository_dispatch 触发（ref 是 refs/heads/dev），靠 ref 推断会把
        // 镜像打成 prod:dev、并且读不到 release notes。
        const deploymentId = core.getInput('deploymentId')
        if (deploymentId && !/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(deploymentId)) {
          core.setFailed('deploymentId must be 1-64 characters, start with a letter or digit, and contain only letters, digits, hyphens, or underscores.')
          return
        }

        const branchFromRef = getBranchByHead(ref) || getBranchByTag(ref)
        const branch = topTagName.trim() || branchFromRef
        const {repository, pusher} = pushPayload || {}
        const {full_name} = repository || {}
        const {name: pusherName} = pusher || {}
        const [, outRepository] = full_name.split('/')
        const deploymentRepository = topRepository || full_name
        const [, topRepositoryName] = deploymentRepository.split('/')
        const tagUrl = getTagUrl(deploymentRepository)
        const timestamp = formatTime(new Date(), '{yy}-{mm}-{dd}-{h}-{i}-{s}')

        const productionTag = topTagName.trim()
        const arm64Smoke = isArm64SmokeTag(outRepository, productionTag)
        if (arm64Smoke && (github.context.eventName !== 'workflow_dispatch' || !allowArm64Smoke)) {
          core.setFailed('ARM64 smoke tags require an updated manual Production workflow.')
          return
        }
        const envLookupBranch = productionTag
          ? resolveProdEnvBranchFromReleaseTag(arm64Smoke ? getArm64SmokeBaseTag(productionTag) : productionTag)
          : branch

        const route =
          getEnvValueByBranch(topRepositoryName, envLookupBranch) ||
          getEnvValueByBranch(outRepository, envLookupBranch)

        if (!route) {
          core.setFailed(`${outRepository} 环境配置不存在（查询环境：${envLookupBranch}，部署 ref：${branch}）`)
          return
        }

        const {SERVER: server, ...baseEnvValue} = route
        const deployServer = arm64Smoke ? getArm64SmokeServer() : getDeployServer(server)

        // `extra` 合并进 envValue，parse 端会一并导出为环境变量，不需要再加一个字段。
        // 用途是把「本次改了什么」告诉部署方，例如只改前端时不必重启后端。
        let envValue = baseEnvValue
        if (extra.trim()) {
          try {
            const parsedExtra = JSON.parse(extra)
            if (parsedExtra && typeof parsedExtra === 'object' && !Array.isArray(parsedExtra)) {
              envValue = {...baseEnvValue, ...parsedExtra}
            } else {
              core.setFailed('extra 必须是一个 JSON 对象')
              return
            }
          } catch {
            // Invalid metadata should not silently fall back to the default route.
            core.setFailed('extra must be valid JSON.')
            return
          }
        }

        // Preserve the existing tag format unless the caller opts in to correlation.
        const dispatchSuffix = deploymentId ? `${timestamp}-${deploymentId}` : timestamp
        const tagName = `${outRepository}/${branch}/${dispatchSuffix}`
        const tagMessage = {
          branch,
          repository: outRepository,
          pushRef: getEnvPathByBranch(envLookupBranch),
          pusherName,
          envValue,
          remoteHost: deployServer?.host ?? remoteHost,
          targetPlatform: deployServer?.platform,
          deploymentMode: arm64Smoke ? DeploymentMode.Arm64Smoke : undefined,
          teamsWebhook
        }
        const ret = await axios<{tag_name?: string}>({
          method: 'POST',
          headers: {
            Accept: 'application/vnd.github.v3+json',
            'content-type': 'application/json',
            Authorization: `Bearer ${githubToken}`
          },
          url: tagUrl,
          data: {
            tag_name: tagName,
            body: JSON.stringify(tagMessage)
          }
        })
        const releaseTag = ret.data?.tag_name
        if (releaseTag !== tagName) {
          throw new Error('GitHub did not confirm the requested deployment Release tag.')
        }

        core.setOutput('deployment_repository', deploymentRepository)
        core.setOutput('deployment_release_tag', releaseTag)
        core.info(`Created deployment Release ${releaseTag} in ${deploymentRepository}.`)
      }
      if (type === 'parse') {
        const {release} = pushPayload || {}
        const {body} = release || {}
        const tagInfo: any = JSON.parse(body)
        const {
          branch: tagBranch,
          repository: tagRepository,
          pushRef,
          envValue,
          remoteHost,
          teamsWebhook
        } = tagInfo || {}
        core.info(`Parsed deployment Release for ${tagRepository}@${tagBranch}.`)
        core.exportVariable('BRANCH', tagBranch)
        core.exportVariable('REPOSITORY', tagRepository)
        core.exportVariable('PUSHREF', pushRef)
        core.exportVariable('REMOTE_HOST', remoteHost)
        core.exportVariable('TEAMS_WEBHOOK', teamsWebhook)
        Object.keys(envValue).forEach((key) => {
          core.exportVariable(key, envValue[key])
        })
      }
    } catch (error) {
      const e: any = error
      core.setFailed(e.message)
    }
}
run()
