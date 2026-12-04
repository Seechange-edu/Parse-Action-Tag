# tag-parse-action

When TypeScript changes, run `pnpm test` and `pnpm build`. Check in the rebuilt `dist/index.js` because it is the Action's entry point.

## Deployment release correlation

`stringify` creates a GitHub Release in the deployment repository. After GitHub confirms the created tag, the Action returns:

| Output | Value |
| --- | --- |
| `deployment_repository` | The destination in `owner/repository` form. Defaults to the current repository if no destination is passed. |
| `deployment_release_tag` | The exact tag of the Release created in that repository. |

These outputs identify the dispatch. They do not indicate that the downstream workflow has started, finished, or passed its service health checks. The caller should use both values to find the corresponding deployment run.

Set `deploymentId` when the caller needs to distinguish multiple deployments created in the same second. It accepts 1–64 ASCII characters, starts with a letter or digit, and allows letters, digits, hyphens, and underscores. Use the source run ID and run attempt. If one run dispatches the same repository more than once, also add a distinct suffix for each dispatch. With no identifier, the existing `<source repo>/<ref>/<timestamp>` tag format is unchanged.

```yaml
- name: Trigger backend deployment
  id: trigger-backend
  uses: Seechange-edu/Parse-Action-Tag@main
  with:
    type: stringify
    repository: Seechange-edu/act-nexus-ai-backend
    githubToken: ${{ secrets.ACTION_TOKEN }}
    tagName: ${{ github.event.release.tag_name }}
    deploymentId: ${{ github.run_id }}-${{ github.run_attempt }}
```

Read `steps.trigger-backend.outputs.deployment_repository` and `steps.trigger-backend.outputs.deployment_release_tag` in the caller. A failed trigger does not return those outputs. The `parse` mode still reads the original Release body and exports the existing deployment environment variables.
