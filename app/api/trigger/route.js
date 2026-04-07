// app/api/trigger/route.js
// Vercel Edge Function — dispatches GitHub Actions workflow

export const runtime = "edge";

export async function POST(req) {
  try {
    const { url, duration = 30 } = await req.json();

    if (!url || !url.startsWith("http")) {
      return Response.json({ error: "URL inválida" }, { status: 400 });
    }

    const jobId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const ghRes = await fetch(
      `https://api.github.com/repos/${process.env.GITHUB_REPO}/actions/workflows/generate-demo.yml/dispatches`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
        body: JSON.stringify({
          ref: "main",
          inputs: {
            url,
            duration: String(duration),
            job_id: jobId,
          },
        }),
      }
    );

    if (!ghRes.ok) {
      const err = await ghRes.text();
      console.error("GitHub API error:", err);
      return Response.json(
        { error: "Error al disparar workflow" },
        { status: 500 }
      );
    }

    return Response.json({ jobId, status: "queued" });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Error interno" }, { status: 500 });
  }
}
