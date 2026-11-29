import { defaultBlockSpecs } from '@blocknote/core';

// Media links are handled by the dedicated video lesson. File attachments are a separate feature.
const { audio, file, image, video, ...lessonBlockSpecs } = defaultBlockSpecs;
void audio;
void file;
void image;
void video;

export { lessonBlockSpecs };
