const availableImages = new Map<string, File>();

export function rememberImage(inspectionId: string, file: File) {
  availableImages.set(inspectionId, file);
  if (availableImages.size > 6) availableImages.delete(availableImages.keys().next().value!);
}

export function getImage(inspectionId: string) {
  return availableImages.get(inspectionId);
}

export function clearImages() {
  availableImages.clear();
}

export async function validateImage(file: File): Promise<string | null> {
  if (!/\.(jpe?g|png)$/i.test(file.name) || (file.type && !['image/jpeg', 'image/png'].includes(file.type))) {
    return 'Choose a JPG, JPEG or PNG image.';
  }
  if (file.size > 10 * 1024 * 1024) return 'The image must be 10 MB or smaller.';
  try {
    const bitmap = await createImageBitmap(file);
    bitmap.close();
    return null;
  } catch {
    return 'This file could not be opened as an image.';
  }
}
