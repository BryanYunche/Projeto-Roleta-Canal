import spec from "../../../openapi.json";

type Operation = { summary?: string };
type PathItem = Record<string, Operation>;

export default function DocsPage() {
  const paths = Object.entries(spec.paths as Record<string, PathItem>);
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <a href="/" className="text-sm text-ember">Voltar ao estúdio</a>
      <h1 className="mt-4 font-display text-4xl">API RouletteForge</h1>
      <p className="mt-3 text-mist">{spec.info.description}</p>
      <p className="mt-2 text-sm text-stone-300">Documento bruto em <a className="text-ember" href="/api/v1/openapi">/api/v1/openapi</a> e na raiz <code>openapi.json</code>.</p>
      <div className="mt-8 space-y-4">
        {paths.map(([pathname, item]) => (
          <section key={pathname} className="rounded-2xl border border-line bg-panel p-4">
            <h2 className="font-mono text-sm text-stone-100">{pathname}</h2>
            <ul className="mt-2 space-y-1 text-sm text-mist">
              {Object.entries(item).map(([method, operation]) => (
                <li key={method}><span className="mr-2 uppercase text-ember">{method}</span>{operation.summary}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <pre className="mt-8 overflow-auto rounded-2xl bg-ink p-4 text-xs text-stone-300">{`curl -X POST http://localhost:3000/api/v1/roulettes/$ID/simulate \\
  -H 'content-type: application/json' \\
  -d '{"seed":42}'

curl -X POST http://localhost:3000/api/v1/roulettes/$ID/render \\
  -H 'content-type: application/json' \\
  -d '{"seed":42,"fps":30}'`}</pre>
    </main>
  );
}
