import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/groq/$")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const apiKey = process.env.GROQ_API_KEY || process.env.VITE_GROQ_API_KEY;
        if (!apiKey) {
          return new Response(
            JSON.stringify({
              error: { message: "Groq API key is not configured on the server." },
            }),
            { status: 500, headers: { "Content-Type": "application/json" } },
          );
        }

        const splat = (params._splat ?? "").replace(/^\/+/, "");
        const targetUrl = `https://api.groq.com/${splat}`;
        const body = await request.text();

        const upstream = await fetch(targetUrl, {
          method: "POST",
          headers: {
            "Content-Type": request.headers.get("content-type") ?? "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body,
        });

        const responseText = await upstream.text();
        return new Response(responseText, {
          status: upstream.status,
          headers: {
            "Content-Type": upstream.headers.get("content-type") ?? "application/json",
          },
        });
      },
    },
  },
});
