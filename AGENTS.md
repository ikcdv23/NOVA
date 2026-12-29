## Ramas de trabajo

Antes de editar código partiendo de `dev`, crea una rama de trabajo y cámbiate a ella. Los cambios se integran en `dev` mediante un pull request.

## Skills de NOVA

Consulta [AI-SKILLS.md](AI-SKILLS.md) para seleccionar las instrucciones pertinentes a la tarea. Carga solo las necesarias y contrasta sus referencias con el código y las pruebas actuales. Las instrucciones del usuario prevalecen sobre los flujos sugeridos.

Para el diseño frontend de NOVA, utiliza la skill del proyecto `frontend-ux` y no apliques `design-taste-frontend` salvo que el usuario la solicite expresamente.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
