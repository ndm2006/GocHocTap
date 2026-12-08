import { demoCourses } from './demo-courses.ts';
import { extraCourses } from './extra-courses.ts';
import { showcaseCourses } from './showcase-courses.ts';

export const sampleCatalog = [
  showcaseCourses[0],
  ...demoCourses.slice(1),
  ...extraCourses.slice(0, -1),
  showcaseCourses[1],
].map((course, index) => ({
  ...course,
  position: index + 1,
  modules: course.modules.map((module, moduleIndex) => ({
    title: module.title,
    lessons: module.lessons.map((lesson, lessonIndex) => ({
      ...lesson,
      content: lesson.content.replace(
        /^(Mục tiêu|Làm theo mẫu|Thực hành|Tình huống|Ví dụ với tệp mẫu gốc|Nguồn và giấy phép)$/gm,
        '### $1',
      ),
      acceptsPracticeSubmission:
        (index === 0 || index === 11) &&
        ((moduleIndex === 1 && lessonIndex === 0) ||
          (moduleIndex === course.modules.length - 1 && lessonIndex === module.lessons.length - 1)),
    })),
  })),
}));
