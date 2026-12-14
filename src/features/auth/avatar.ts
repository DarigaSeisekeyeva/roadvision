const supportedTypes = ['image/jpeg', 'image/png', 'image/webp'];
const maxFileBytes = 5 * 1024 * 1024;
const avatarSize = 192;

export async function prepareProfilePhoto(file: File): Promise<string> {
  if (!supportedTypes.includes(file.type)) throw new Error('Choose a JPG, PNG or WebP image.');
  if (file.size > maxFileBytes) throw new Error('Choose an image up to 5 MB.');

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('This file could not be opened as an image.');
  });
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = avatarSize;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('The profile photo could not be prepared.');
    const side = Math.min(bitmap.width, bitmap.height);
    context.fillStyle = '#fff';
    context.fillRect(0, 0, avatarSize, avatarSize);
    context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, avatarSize, avatarSize);
    return canvas.toDataURL('image/jpeg', 0.88);
  } finally {
    bitmap.close();
  }
}
