export const thumbnailExtensions = '.png,.jpg,.jpeg,.webp,.gif';
export const resourceExtensions = `${thumbnailExtensions},.pdf,.txt,.zip`;

export function uploadForm(file: File) {
  const data = new FormData();
  data.append('file', file);
  return data;
}

export function uploadError(error: unknown, fallback: string) {
  const status = (error as { response?: { status?: number } })?.response?.status;
  if (status === 413) return 'Tệp vượt quá dung lượng tối đa.';
  if (status === 415) return 'Định dạng tệp không được hỗ trợ hoặc không khớp với đuôi tệp.';
  return fallback;
}
