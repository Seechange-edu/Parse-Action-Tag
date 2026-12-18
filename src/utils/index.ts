/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable github/array-foreach */

export const getBranchByHead = (ref: string): string => {
  if (ref.includes('refs/heads/')) {
    return ref.replace('refs/heads/', '')
  }
  return ''
}

export const getBranchByTag = (ref: string): string => {
  if (ref.includes('refs/tags/release/')) {
    const commitMsg = ref.replace('refs/tags/', '')
    const index = commitMsg.lastIndexOf('-v')
    return commitMsg.slice(0, index)
  }
  return ''
}

export const getSyncBranch = (ref: string): string => {
  if (ref.includes('refs/heads/')) {
    return ref.replace('refs/heads/', '')
  }
  if (ref.includes('refs/tags/release/')) {
    const commitMsg = ref.replace('refs/tags/', '')
    const index = commitMsg.lastIndexOf('-dev-v')
    return commitMsg.slice(0, index)
  }
  return ''
}

export const getEnvPathByBranch = (branch: string): string => {
  // prod-* 变体（如 prod-aimcup）走生产通道 prod，与 dev-* 归到 dev 同理
  if (branch.startsWith('prod-') && branch.length > 'prod-'.length) {
    return 'prod'
  }
  if (['dev', 'uat', 'prod'].includes(branch)) {
    return branch
  }
  return 'dev'
}

export const getTagUrl = (repository: string): string => {
  return `https://api.github.com/repos/${repository}/releases`
}

/**
 * 格式化时间
 *
 * @param  {time} 时间
 * @param  {cFormat} 格式
 * @return {String} 字符串
 *
 * @example formatTime('2018-1-29', '{y}/{m}/{d} {h}:{i}:{s}') // -> 2018/01/29 00:00:00
 */
export const formatTime = (dateTime: any, cFormat: string): string => {
  let time = dateTime
  if (`${time}`.length === 10) {
    time = +time * 1000
  }

  const format = cFormat || '{y}-{m}-{d} {h}:{i}:{s}'
  let date
  if (typeof time === 'object') {
    date = time
  } else {
    date = new Date(time)
  }

  const formatObj: any = {
    y: date.getFullYear(),
    // eslint-disable-next-line @typescript-eslint/restrict-plus-operands
    m: date.getMonth() + 1,
    d: date.getDate(),
    h: date.getHours(),
    i: date.getMinutes(),
    s: date.getSeconds(),
    a: date.getDay()
  }
  const time_str = format.replace(/{(y|m|d|h|i|s|a)+}/g, (result, key) => {
    let value = formatObj[key]
    if (key === 'a')
      return ['一', '二', '三', '四', '五', '六', '日'][value - 1]
    if (result.length > 0 && value < 10) {
      value = `0${value}`
    }
    return value || 0
  })
  return time_str
}

enum RepositoryEnum {
  CMS_FRONTEND = 'cms-frontend',
  CMS_BACKEND = 'cms_backend',
  THINK_AND_SPEAK_BACKEND = 'think-and-speak-backend',
  THINK_AND_SPEAK_FRONTEND = 'think-and-speak-frontend',
  EVENT_BACKEND = 'event-backend',
  EVENT_FRONTEND = 'event-frontend',
  OFFICIAL_WEBSITE = 'official_website',
  NEXUS_AI_FRONTEND = 'act-nexus-ai-frontend',
  NEXUS_AI_BACKEND = 'act-nexus-ai-backend',
  SFS = 'smart_file_system',
  AI_TUTOR = 'AI-Tutor-Backend',
  SEECHANGE_SLIDESHOW = 'seechange-slides',
  THINK_AND_SPEAK = 'think-and-speak',
  HIRING_SCOUT = 'hiring-scout',
  API_METER = 'api-meter',
  SEECHANGE_STUDIO = 'seechange-studio',
  SEECHANGE_HUB = 'seechange-hub'
}

enum DeployServer {
  HkDev = 'hk-dev',
  HkProd = 'hk-prod',
  HkProdV2 = 'hk-prod-v2',
  SgDev = 'sg-dev',
  SgProd = 'sg-prod'
}

enum TargetPlatform {
  Amd64 = 'linux/amd64',
  Arm64 = 'linux/arm64'
}

const ARM64_SMOKE_SUFFIX = '-arm64'
const ARM64_SMOKE_REPOSITORIES = new Set<string>()

export const isArm64SmokeTag = (repository: string, tag: string) =>
  ARM64_SMOKE_REPOSITORIES.has(repository) && tag.endsWith(ARM64_SMOKE_SUFFIX)

export const getArm64SmokeBaseTag = (tag: string) => tag.slice(0, -ARM64_SMOKE_SUFFIX.length)

export enum DeploymentMode {
  Arm64Smoke = 'arm64-smoke'
}

const DEPLOY_SERVERS: Record<DeployServer, { host: string; platform: TargetPlatform }> = {
  [DeployServer.HkDev]: { host: '18.167.40.28', platform: TargetPlatform.Amd64 },
  [DeployServer.HkProd]: { host: '18.167.190.55', platform: TargetPlatform.Amd64 },
  [DeployServer.HkProdV2]: { host: '95.40.224.192', platform: TargetPlatform.Arm64 },
  [DeployServer.SgDev]: { host: '47.130.85.119', platform: TargetPlatform.Amd64 },
  [DeployServer.SgProd]: { host: '47.128.210.229', platform: TargetPlatform.Amd64 }
}

export const getDeployServer = (server: DeployServer | undefined) =>
  server === undefined ? undefined : DEPLOY_SERVERS[server]

export const getArm64SmokeServer = () => DEPLOY_SERVERS[DeployServer.HkProdV2]

const REPOSITORY_ENV_MAP = {
    [RepositoryEnum.CMS_FRONTEND]: {
      dev: {
        SERVER: DeployServer.HkDev,
        NAME: 'cms-dev',
        ACTIVE: 'dev',
        // IMAGE: 'registry.digitalocean.com/seechange/cms:dev',
        PORT: 3000,
        OUT_PORT: 13003
      },
      uat: {
        SERVER: DeployServer.HkDev,
        NAME: 'cms-uat',
        ACTIVE: 'uat',
        // IMAGE: 'registry.digitalocean.com/seechange/cms:uat',
        PORT: 3000,
        OUT_PORT: 3003
      },
      prod: {
        SERVER: DeployServer.HkProdV2,
        NAME: 'cms',
        ACTIVE: 'prod',
        PORT: 3000,
        OUT_PORT: 3003
      }
    },
    [RepositoryEnum.CMS_BACKEND]: {
      dev: {
        SERVER: DeployServer.HkDev,
        NAME: 'cms-api-dev',
        ACTIVE: 'dev',
        // IMAGE: 'registry.digitalocean.com/seechange/cms-api:dev',
        PORT: 9003,
        OUT_PORT: 19003,
        RUN_ARGS: '-m 2048m -e SPRING_PROFILES_ACTIVE=dev -v /home/forge/dev-cms-api.seechange-edu.com/logs:/app/logs'
      },
      uat: {
        SERVER: DeployServer.HkDev,
        NAME: 'cms-api-uat',
        ACTIVE: 'uat',
        // IMAGE: 'registry.digitalocean.com/seechange/cms-api:uat',
        PORT: 9003,
        OUT_PORT: 9003,
        RUN_ARGS: '-m 2048m -e SPRING_PROFILES_ACTIVE=uat -v /home/forge/uat-cms-api.seechange-edu.com/logs:/app/logs'
      },
      prod: {
        SERVER: DeployServer.HkProdV2,
        NAME: 'cms-api',
        ACTIVE: 'prod',
        PORT: 9003,
        OUT_PORT: 9003,
        RUN_ARGS: '-m 2048m -e SPRING_PROFILES_ACTIVE=prod -v /home/forge/prod-cms-api.seechange-edu.com/logs:/app/logs'
      }
    },
    [RepositoryEnum.THINK_AND_SPEAK_BACKEND]: {
      dev: {
        SERVER: DeployServer.HkDev,
        NAME: 'think-and-speak-api-dev',
        // IMAGE: 'registry.digitalocean.com/seechange/think-and-speak-api:dev',
        ACTIVE: 'dev',
        PORT: 9001,
        OUT_PORT: 19001,
        PORT1: 9011,
        OUT_PORT1: 19011,
        RUN_ARGS: '-m 2048m -e SPRING_PROFILES_ACTIVE=dev -v /home/forge/dev-think-and-speak-api.seechange-edu.com/logs:/app/logs'
      },
      uat: {
        SERVER: DeployServer.HkDev,
        NAME: 'think-and-speak-api-uat',
        // IMAGE: 'latest',
        // IMAGE: 'registry.digitalocean.com/seechange/think-and-speak-api:uat',
        ACTIVE: 'uat',
        PORT: 9001,
        OUT_PORT: 9001,
        PORT1: 9011,
        OUT_PORT1: 9011,
        RUN_ARGS: '-m 2048m -e SPRING_PROFILES_ACTIVE=uat -v /home/forge/uat-think-and-speak-api.seechange-edu.com/logs:/app/logs'
      },
      prod: {
        SERVER: DeployServer.HkProd,
        NAME: 'think-and-speak-api',
        ACTIVE: 'prod',
        PORT: 9001,
        OUT_PORT: 9001,
        PORT1: 9011,
        OUT_PORT1: 9011,
        RUN_ARGS: '-m 4096m -e SPRING_PROFILES_ACTIVE=prod -v /home/forge/prod-think-and-speak-api.seechange-edu.com/logs:/app/logs'
      }
    },
    [RepositoryEnum.THINK_AND_SPEAK_FRONTEND]: {
      dev: {
        SERVER: DeployServer.HkDev,
        PREV_NAME: 'speaking-exercise-web-dev',
        NAME: 'think-and-speak-web-dev',
        ACTIVE: 'dev',
        // IMAGE: 'registry.digitalocean.com/seechange/speaking-exercise-web:dev',
        PORT: 3000,
        OUT_PORT: 13000
      },
      uat: {
        SERVER: DeployServer.HkDev,
        PREV_NAME: 'speaking-exercise-web-uat',
        NAME: 'think-and-speak-web-uat',
        ACTIVE: 'uat',
        // IMAGE: 'registry.digitalocean.com/seechange/speaking-exercise-web:uat',
        PORT: 3000,
        OUT_PORT: 3000
      },
      prod: {
        SERVER: DeployServer.HkProd,
        PREV_NAME: 'speaking-exercise-web',
        NAME: 'think-and-speak-web-prod',
        ACTIVE: 'prod',
        PORT: 3000,
        OUT_PORT: 3000
      }
    },
    [RepositoryEnum.EVENT_BACKEND]: {
      dev: {
        SERVER: DeployServer.HkDev,
        NAME: 'event-api-dev',
        ACTIVE: 'dev',
        // IMAGE: 'registry.digitalocean.com/seechange/event-api:dev',
        PORT: 9002,
        OUT_PORT: 19002,
        RUN_ARGS: '-m 1024m -e SPRING_PROFILES_ACTIVE=dev -v /home/forge/dev-event-api.seechange-edu.com/logs:/app/logs'
      },
      uat: {
        SERVER: DeployServer.HkDev,
        NAME: 'event-api-uat',
        ACTIVE: 'uat',
        // IMAGE: 'registry.digitalocean.com/seechange/event-api:uat',
        PORT: 9002,
        OUT_PORT: 9002,
        RUN_ARGS: '-m 1024m -e SPRING_PROFILES_ACTIVE=uat -v /home/forge/uat-event-api.seechange-edu.com/logs:/app/logs'
      },
      prod: {
        SERVER: DeployServer.HkProdV2,
        NAME: 'event-api',
        ACTIVE: 'prod',
        PORT: 9002,
        OUT_PORT: 9002,
        RUN_ARGS: '-m 1024m -e SPRING_PROFILES_ACTIVE=prod -v /home/forge/prod-event-api.seechange-edu.com/logs:/app/logs'
      }
    },
    [RepositoryEnum.EVENT_FRONTEND]: {
      dev: {
        SERVER: DeployServer.HkDev,
        NAME: 'scmun-dev',
        ACTIVE: 'dev',
        // IMAGE: 'registry.digitalocean.com/seechange/scmun:dev',
        PORT: 3000,
        OUT_PORT: 13002
      },
      uat: {
        SERVER: DeployServer.HkDev,
        NAME: 'scmun-uat',
        ACTIVE: 'uat',
        // IMAGE: 'registry.digitalocean.com/seechange/scmun:uat',
        PORT: 3000,
        OUT_PORT: 3002
      },
      prod: {
        SERVER: DeployServer.HkProdV2,
        NAME: 'scmun',
        ACTIVE: 'prod',
        PORT: 3000,
        OUT_PORT: 3002
      },
      // prod 变体：ECR 路径走 PUSHREF（prod-* 都归到 prod），镜像 tag 用发版 tag（BRANCH），
      // 即 prod:aimcup-v1.0.0——版本号可见。容器名/端口用 NAME/OUT_PORT 区分。
      'prod-aimcup': {
        SERVER: DeployServer.HkProdV2,
        NAME: 'aimcup-prod',
        ACTIVE: 'aimcup-prod',
        PORT: 3000,
        OUT_PORT: 3009,
        ENV_FILE: 'prod-aimcup.env'
      },
      'prod-oxford': {
        SERVER: DeployServer.HkProdV2,
        NAME: 'oxford-prod',
        ACTIVE: 'oxford-prod',
        PORT: 3000,
        OUT_PORT: 3010,
        ENV_FILE: 'prod-oxford.env'
      },
      'prod-ipdc': {
        SERVER: DeployServer.HkProdV2,
        NAME: 'ipdc-prod',
        ACTIVE: 'ipdc-prod',
        PORT: 3000,
        OUT_PORT: 3013,
        ENV_FILE: 'prod-ipdc.env'
      },
      'prod-ipdc-judge': {
        SERVER: DeployServer.HkProdV2,
        NAME: 'ipdc-judge-prod',
        ACTIVE: 'ipdc-judge-prod',
        PORT: 3000,
        OUT_PORT: 3014,
        ENV_FILE: 'prod-ipdc-judge.env'
      },
      // 发版 tag 如 school-v2.2.6 → prod-school，镜像 prod:school-v2.2.6（解析见 resolveProdEnvBranchFromReleaseTag）
      'prod-school': {
        SERVER: DeployServer.HkProdV2,
        NAME: 'scmun-school',
        ACTIVE: 'scmun-school',
        PORT: 3000,
        OUT_PORT: 3004,
        ENV_FILE: 'prod.env'
      },
      // 发版 tag 如 shanghai-debate-v1.0.0 → prod-shanghai-debate，镜像 prod:shanghai-debate-v1.0.0
      'prod-shanghai-debate': {
        SERVER: DeployServer.HkProdV2,
        NAME: 'shanghai-debate-prod',
        ACTIVE: 'shanghai-debate-prod',
        PORT: 3000,
        OUT_PORT: 3011,
        ENV_FILE: 'prod-shanghai-debate.env'
      },
      'prod-sunday-sparring': {
        SERVER: DeployServer.HkProdV2,
        NAME: 'sunday-sparring-prod',
        ACTIVE: 'sunday-sparring-prod',
        PORT: 3000,
        OUT_PORT: 3012,
        ENV_FILE: 'prod-sunday-sparring.env'
      },
      'prod-general-register': {
        SERVER: DeployServer.HkProdV2,
        NAME: 'general-register-prod',
        ACTIVE: 'general-register-prod',
        PORT: 3000,
        OUT_PORT: 3016,
        ENV_FILE: 'prod-general-register.env'
      },
      'dev-oxford':{
        SERVER: DeployServer.HkDev,
        NAME: 'dev-oxford',
        ACTIVE: 'dev-oxford',
        // IMAGE: 'registry.digitalocean.com/seechange/scmun:dev-oxford',
        PORT: 3000,
        OUT_PORT: 13004
      },
      'dev-ipdc':{
        SERVER: DeployServer.HkDev,
        NAME: 'dev-ipdc',
        ACTIVE: 'dev-ipdc',
        // IMAGE: 'registry.digitalocean.com/seechange/scmun:dev-ipdc',
        PORT: 3000,
        OUT_PORT: 3008
      },
      'dev-ipdc-judge':{
        SERVER: DeployServer.HkDev,
        NAME: 'dev-ipdc-judge',
        ACTIVE: 'dev-ipdc-judge',
        // IMAGE: 'registry.digitalocean.com/seechange/scmun:dev-ipdc-judge',
        PORT: 3000,
        OUT_PORT: 13006
      },
      'dev-aimcup':{
        SERVER: DeployServer.HkDev,
        NAME: 'dev-aimcup',
        ACTIVE: 'dev-aimcup',
        // IMAGE: 'registry.digitalocean.com/seechange/scmun:dev-aimcup',
        PORT: 3000,
        OUT_PORT: 13009
      }
    },
    [RepositoryEnum.OFFICIAL_WEBSITE]: {
      dev: {
        SERVER: DeployServer.HkDev,
        NAME: 'official-website-dev',
        ACTIVE: 'dev',
        // IMAGE: 'registry.digitalocean.com/seechange/official-website:dev',
        PORT: 3000,
        OUT_PORT: 13007
      },
      uat: {
        SERVER: DeployServer.HkDev,
        NAME: 'official-website-uat',
        ACTIVE: 'uat',
        // IMAGE: 'registry.digitalocean.com/seechange/official-website:uat',
        PORT: 3000,
        OUT_PORT: 3007
      },
      prod: {
        SERVER: DeployServer.HkProd,
        NAME: 'official-website',
        ACTIVE: 'prod',
        PORT: 3000,
        OUT_PORT: 3007
      }
    },
    [RepositoryEnum.NEXUS_AI_FRONTEND]: {
      dev: {
        SERVER: DeployServer.SgDev,
        NAME: 'nexus-ai-frontend-dev',
        ACTIVE: 'dev',
        PORT: 80,
        OUT_PORT: 15173
      },
      uat: {
        SERVER: DeployServer.SgDev,
        NAME: 'nexus-ai-frontend-uat',
        ACTIVE: 'uat',
        PORT: 80,
        OUT_PORT: 25173
      },
      prod: {
        SERVER: DeployServer.SgProd,
        NAME: 'nexus-ai-frontend-prod',
        ACTIVE: 'prod',
        PORT: 80,
        OUT_PORT: 5173
      }
    },
    [RepositoryEnum.NEXUS_AI_BACKEND]: {
      dev: {
        SERVER: DeployServer.SgDev,
        NAME: 'nexus-ai-backend-dev',
        ACTIVE: 'dev',
        PORT: 8000,
        OUT_PORT: 18000,
        // Extra `docker run` args, injected as ${{ env.RUN_ARGS }}. Empty for now; fill to
        // override/tune deploy (e.g. '-m 2048m -e KEY=val -v host:container') without touching CI.
        RUN_ARGS: ''
      },
      uat: {
        SERVER: DeployServer.SgDev,
        NAME: 'nexus-ai-backend-uat',
        ACTIVE: 'uat',
        PORT: 8000,
        OUT_PORT: 28000,
        RUN_ARGS: ''
      },
      prod: {
        SERVER: DeployServer.SgProd,
        NAME: 'nexus-ai-backend-prod',
        ACTIVE: 'prod',
        PORT: 8000,
        OUT_PORT: 8000,
        RUN_ARGS: ''
      }
    },
    [RepositoryEnum.SFS]: {
      dev: {
        SERVER: DeployServer.SgDev,
        NAME: 'smart-file-system-dev',
        ACTIVE: 'dev',
        PORT: 5000,
        OUT_PORT: 18002
      },
      uat: {
        SERVER: DeployServer.SgDev,
        NAME: 'smart-file-system-uat',
        ACTIVE: 'uat',
        PORT: 5000,
        OUT_PORT: 28002
      },
      prod: {
        SERVER: DeployServer.SgProd,
        NAME: 'smart-file-system-prod',
        ACTIVE: 'prod',
        PORT: 5000,
        OUT_PORT: 8002
      }
    },
    [RepositoryEnum.AI_TUTOR]: {
      dev: {
        SERVER: DeployServer.HkDev,
        NAME: 'ai-tutor-backend-dev',
        ACTIVE: 'dev',
        PORT: 8001,
        OUT_PORT: 18001,
        RUN_ARGS: '-m 2048m --memory-swap 2048m',
        RUN_ARGS_WORKER: '-m 512m --memory-swap 512m'
      },
      uat: {
        SERVER: DeployServer.HkDev,
        NAME: 'ai-tutor-backend-uat',
        ACTIVE: 'uat',
        PORT: 8001,
        OUT_PORT: 8001,
        RUN_ARGS: '-m 2048m --memory-swap 2048m',
        RUN_ARGS_WORKER: '-m 512m --memory-swap 512m'
      },
      prod: {
        SERVER: DeployServer.HkProd,
        NAME: 'ai-tutor-backend-prod',
        ACTIVE: 'prod',
        PORT: 8001,
        OUT_PORT: 8001,
        RUN_ARGS: '-m 2048m --memory-swap 2048m',
        RUN_ARGS_WORKER: '-m 512m --memory-swap 512m'
      }
    },
    [RepositoryEnum.SEECHANGE_SLIDESHOW]: {
      dev: {
        SERVER: DeployServer.SgDev,
        NAME: 'seechange-slideshow-dev',
        ACTIVE: 'dev',
        PORT: 80,
        OUT_PORT: 15174
      },
      uat: {
        SERVER: DeployServer.SgDev,
        NAME: 'seechange-slideshow-uat',
        ACTIVE: 'uat',
        PORT: 80,
        OUT_PORT: 25174
      },
      prod: {
        SERVER: DeployServer.SgProd,
        NAME: 'seechange-slideshow-prod',
        ACTIVE: 'prod',
        PORT: 80,
        OUT_PORT: 5174
      }
    },
    [RepositoryEnum.THINK_AND_SPEAK]: {
        dev: {
          SERVER: DeployServer.HkDev,
            NAME: 'think-and-speak-dev',
            ACTIVE: 'dev',
            PORT: 3000,
            OUT_PORT: 13005
        },
        uat: {
          SERVER: DeployServer.HkDev,
            NAME: 'think-and-speak-uat',
            ACTIVE: 'uat',
            PORT: 3000,
            OUT_PORT: 3005
        },
        prod: {
          SERVER: DeployServer.HkProd,
            NAME: 'think-and-speak',
            ACTIVE: 'prod',
            PORT: 3000,
            OUT_PORT: 3005
        }
    },
    [RepositoryEnum.HIRING_SCOUT]: {
      // Node app; env is baked per-ACTIVE at build time by the Dockerfile (--build-arg ACTIVE), so no ENV_FILE here.
      // DEV is inactive. Keep the previous configuration for future use.
      // dev: {
      //   SERVER: DeployServer.HkDev,
      //   NAME: 'hiring-scout-dev',
      //   ACTIVE: 'dev',
      //   PORT: 5000,
      //   OUT_PORT: 13015,
      //   RUN_ARGS: ''
      // },
      prod: {
        SERVER: DeployServer.HkProd,
        NAME: 'hiring-scout',
        ACTIVE: 'prod',
        PORT: 5000,
        OUT_PORT: 3015,
        RUN_ARGS: ''
      }
    },
    [RepositoryEnum.API_METER]: {
      // Monorepo with three containers: the backend image runs twice, as the
      // admin API and as the proxy applications call, chosen by SERVICE. The
      // frontend is its own image.
      //
      // They are split because the proxy sits in front of paid API calls and a
      // heavy report query in admin must never add latency to it.
      //
      // Every key here is exported as an env var by `parse`, which is how
      // act-api-meter's ci.yml addresses all three. NAME/PORT/OUT_PORT/RUN_ARGS
      // keep their usual meaning and belong to admin; the other two carry a
      // prefix.
      //
      // NETWORK is a user-defined docker network the three share, so the
      // frontend's nginx can reach admin by container name. Without it
      // proxy_pass has nothing to resolve.
      dev: {
        SERVER: DeployServer.SgDev,
        ACTIVE: 'dev',
        NETWORK: 'api-meter-dev',
        NAME: 'api-meter-admin-dev',
        PORT: 8000,
        OUT_PORT: 18003,
        RUN_ARGS: '-m 1024m',
        PROXY_NAME: 'api-meter-proxy-dev',
        PROXY_PORT: 8000,
        PROXY_OUT_PORT: 18004,
        PROXY_RUN_ARGS: '-m 1024m',
        WEB_NAME: 'api-meter-web-dev',
        WEB_PORT: 80,
        WEB_OUT_PORT: 15175,
        WEB_RUN_ARGS: ''
      },
      // No uat: this is a metering system, and a third environment would be a
      // third set of keys to look after for no extra confidence.
      prod: {
        SERVER: DeployServer.SgProd,
        ACTIVE: 'prod',
        NETWORK: 'api-meter-prod',
        NAME: 'api-meter-admin',
        PORT: 8000,
        OUT_PORT: 8003,
        RUN_ARGS: '-m 2048m',
        PROXY_NAME: 'api-meter-proxy',
        PROXY_PORT: 8000,
        PROXY_OUT_PORT: 8004,
        PROXY_RUN_ARGS: '-m 2048m',
        WEB_NAME: 'api-meter-web',
        WEB_PORT: 80,
        WEB_OUT_PORT: 5175,
        WEB_RUN_ARGS: ''
      }
    },
    [RepositoryEnum.SEECHANGE_STUDIO]: {
      dev: {
        SERVER: DeployServer.HkDev,
        NAME: 'seechange-studio-dev',
        ACTIVE: 'dev',
        PORT: 8080,
        OUT_PORT: 18788,
        RUN_ARGS: '-m 1024m --memory-swap 1024m -e APP_PROFILE=dev'
      },
      // A published release resolves to this entry.
      prod: {
        SERVER: DeployServer.HkProd,
        NAME: 'seechange-studio',
        ACTIVE: 'prod',
        PORT: 8080,
        OUT_PORT: 18788,
        RUN_ARGS: '-m 1024m --memory-swap 1024m -e APP_PROFILE=prod'
      }
    },
    [RepositoryEnum.SEECHANGE_HUB]: {
      // DEV is inactive. Reserve 13017 on HkDev if enabled later.
      // dev: {
      //   SERVER: DeployServer.HkDev,
      //   NAME: 'seechange-hub-dev',
      //   ACTIVE: 'dev',
      //   PORT: 3000,
      //   OUT_PORT: 13017
      // },
      prod: {
        SERVER: DeployServer.HkProd,
        NAME: 'seechange-hub',
        ACTIVE: 'prod',
        PORT: 3000,
        OUT_PORT: 3017
      }
    }
  }

/**
 * Map a release tag to an environment key by variant keyword in either the
 * prefix or suffix (for example, aimcup-v1.0.0 or v1.0.0-aimcup):
 *   aimcup → prod-aimcup; ipdc-judge → prod-ipdc-judge; ipdc → prod-ipdc;
 *   oxford → prod-oxford; school → prod-school;
 *   shanghai-debate → prod-shanghai-debate;
 *   sunday-sparring → prod-sunday-sparring;
 *   general-register → prod-general-register; otherwise prod.
 * Check ipdc-judge before ipdc because its tag also contains ipdc.
 */
export function resolveProdEnvBranchFromReleaseTag(topTagName: string): string {
  const tag = topTagName.trim().toLowerCase()
  if (!tag) {
    return 'prod'
  }
  if (tag.includes('aimcup')) {
    return 'prod-aimcup'
  }
  // ipdc-judge before ipdc — 'ipdc-judge' 里也含 'ipdc'。
  if (tag.includes('ipdc-judge')) {
    return 'prod-ipdc-judge'
  }
  if (tag.includes('ipdc')) {
    return 'prod-ipdc'
  }
  if (tag.includes('oxford')) {
    return 'prod-oxford'
  }
  if (tag.includes('school')) {
    return 'prod-school'
  }
  if (tag.includes('shanghai-debate')) {
    return 'prod-shanghai-debate'
  }
  if (tag.includes('sunday-sparring')) {
    return 'prod-sunday-sparring'
  }
  if (tag.includes('general-register')) {
    return 'prod-general-register'
  }
  return 'prod'
}

export const getEnvValueByBranch = (repository: string, branch: string): any => {
  if (!Object.prototype.hasOwnProperty.call(REPOSITORY_ENV_MAP, repository)) {
    return null
  }
  const envValueMap = REPOSITORY_ENV_MAP[repository as keyof typeof REPOSITORY_ENV_MAP]
  if (!Object.prototype.hasOwnProperty.call(envValueMap, branch)) {
    return null
  }
  return envValueMap[branch as keyof typeof envValueMap]
}
