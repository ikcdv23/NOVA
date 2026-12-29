---
name: pr-workflow
description: Prepara o revisa cambios y pull requests de NOVA, respetando la base dev y el alcance solicitado.
---

# Ramas y pull requests

Comprueba estado, cambios locales, commits, rama base y referencias remotas antes de publicar o revisar. Conserva el trabajo ajeno; revisa el diff para detectar credenciales, archivos de entorno y artefactos accidentales. Una credencial filtrada requiere rotación aunque se retire del diff.

Las ramas de trabajo se integran en `dev` mediante PR, según `AGENTS.md`. Abre o actualiza una PR cuando se solicite y conserva el estado draft o ready pedido. No fusiones ni publiques una aprobación salvo autorización expresa. No reescribas historial remoto sin autorización apropiada.

Describe el comportamiento final y las verificaciones realmente ejecutadas, junto con fallos, omisiones o riesgos relevantes. Al revisar, presenta primero problemas concretos con ubicación e impacto; distingue deuda previa del cambio introducido y comprueba los checks aplicables en `.github/workflows/`.
