// "Start yearly update" button: dispatch the cms-annual-refresh.yml workflow in stage_only mode.
// Needs GITHUB_ACTIONS_TOKEN (fine-grained token with Actions write). Without it the admin page
// shows a link to the repository's Actions page and two plain steps.

export const DEFAULT_REPOSITORY = "bretferree/global-spine-evidence";
export const WORKFLOW_FILE = "cms-annual-refresh.yml";

type Env = Record<string, string | undefined>;

export function repositoryName(env: Env = process.env): string {
  const repo = env.GITHUB_REPOSITORY?.trim();
  return repo && /^[\w.-]+\/[\w.-]+$/.test(repo) ? repo : DEFAULT_REPOSITORY;
}

export function actionsPageUrl(env: Env = process.env): string {
  return `https://github.com/${repositoryName(env)}/actions/workflows/${WORKFLOW_FILE}`;
}

export function dispatchConfigured(env: Env = process.env): boolean {
  return Boolean(env.GITHUB_ACTIONS_TOKEN?.trim());
}

export interface DispatchRequest {
  url: string;
  init: { method: string; headers: Record<string, string>; body: string };
}

export function buildDispatchRequest(env: Env = process.env): DispatchRequest | null {
  const token = env.GITHUB_ACTIONS_TOKEN?.trim();
  if (!token) return null;
  return {
    url: `https://api.github.com/repos/${repositoryName(env)}/actions/workflows/${WORKFLOW_FILE}/dispatches`,
    init: {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ref: "main", inputs: { mode: "stage_only", min_year: "2019" } }),
    },
  };
}

export type Dispatcher = (url: string, init: DispatchRequest["init"]) => Promise<{ ok: boolean; status: number }>;

export async function startYearlyUpdate(
  env: Env = process.env,
  dispatcher: Dispatcher = (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(10000) }),
): Promise<{ ok: boolean; message: string }> {
  const req = buildDispatchRequest(env);
  if (!req) return { ok: false, message: "The update button is not connected to GitHub yet. Use the steps below." };
  try {
    const res = await dispatcher(req.url, req.init);
    if (res.status === 204 || res.ok) {
      return { ok: true, message: "The yearly update has started. It takes up to two hours. Nothing goes live until you press Publish." };
    }
    return { ok: false, message: `GitHub did not start the update (answer ${res.status}). Use the steps below instead.` };
  } catch {
    // A timeout can come after GitHub has already started the run, so this cannot say it did not start.
    return {
      ok: false,
      message: "We could not confirm that GitHub started the update. Check the yearly update page on GitHub for a new run before you start another (steps below).",
    };
  }
}
