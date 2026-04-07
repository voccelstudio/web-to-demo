// app/api/status/route.js
// Polls GitHub Actions run status and returns download URLs when ready

export const runtime = "edge";

const REPO = () => process.env.GITHUB_REPO;
const TOKEN = () => process.env.GITHUB_TOKEN;

const ghFetch = (path) =>
  fetch(`https://api.github.com/repos/${REPO()}${path}`, {
    headers: {
      Authorization: `Bearer ${TOKEN()}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const jobId = searchParams.get("jobId");

  if (!jobId) {
    return Response.json({ error: "jobId requerido" }, { status: 400 });
  }

  try {
    // Get recent workflow runs
    const runsRes = await ghFetch(
      `/actions/workflows/generate-demo.yml/runs?per_page=20`
    );
    const { workflow_runs } = await runsRes.json();

    // Find the run matching our jobId (passed as workflow input)
    const run = workflow_runs?.find((r) => r.name?.includes(jobId) || r.display_title?.includes(jobId));

    if (!run) {
      // Run might still be queuing
      return Response.json({ status: "queued", progress: 5 });
    }

    const { status, conclusion, id } = run;

    // Map GitHub status to our UI status
    if (status === "queued") {
      return Response.json({ status: "queued", progress: 10 });
    }

    if (status === "in_progress") {
      // Estimate progress from elapsed time (runs ~3-8 min)
      const elapsed = (Date.now() - new Date(run.created_at).getTime()) / 1000;
      const progress = Math.min(Math.floor((elapsed / 360) * 85) + 10, 90);
      return Response.json({ status: "processing", progress, runId: id });
    }

    if (status === "completed") {
      if (conclusion === "failure" || conclusion === "cancelled") {
        return Response.json({ status: "error", error: `Workflow ${conclusion}` });
      }

      // Build release download URLs
      const tag = `demo-${jobId}`;
      const base = `https://github.com/${REPO()}/releases/download/${tag}`;

      return Response.json({
        status: "done",
        progress: 100,
        downloads: {
          whatsapp: `${base}/demo_whatsapp_${jobId}.mp4`,
          instagram: `${base}/demo_instagram_${jobId}.mp4`,
          tiktok: `${base}/demo_tiktok_${jobId}.mp4`,
        },
      });
    }

    return Response.json({ status: "unknown", progress: 0 });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Error consultando estado" }, { status: 500 });
  }
}
