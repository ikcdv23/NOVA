// Cabeceras de /media/[id]. Aisladas para poder probarlas sin base de datos.
export function imageCacheControl(published: boolean) {
  // El identificador cambia al volver a subir la foto: el contenido es inmutable.
  return published ? 'public, max-age=31536000, immutable' : 'private, no-store';
}

export function imageEtag(checksum: string | null) {
  return checksum ? `"${checksum}"` : null;
}
