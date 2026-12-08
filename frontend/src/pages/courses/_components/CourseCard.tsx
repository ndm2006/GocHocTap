import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { CourseCover } from '@/components/CourseCover';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ROUTES } from '@/lib/routes';
import type { CourseDto } from '@/types';

export function CourseCard({ course }: { course: CourseDto }) {
  return (
    <Link
      to={ROUTES.COURSE_DETAIL(course.id)}
      className="group block h-full rounded-2xl focus-visible:outline-2 focus-visible:outline-study-accent"
    >
      <Card className="h-full gap-0 overflow-hidden rounded-2xl border border-study-line py-0 ring-0 transition-colors group-hover:border-study-accent [&>div:first-child]:aspect-video">
        <CourseCover course={course} />

        <CardContent className="flex flex-1 flex-col p-4">
          <p className="mb-2 text-xs font-semibold text-study-accent">
            {course.requiresApproval === false ? 'Học công khai' : 'Cần giảng viên duyệt'}
          </p>
          <h3
            className="mb-2 line-clamp-2 text-base leading-snug font-semibold text-foreground"
            title={course.title}
          >
            {course.title}
          </h3>

          <p className="mb-4 line-clamp-2 text-sm text-muted-foreground">{course.description}</p>

          <div className="mt-auto flex items-center gap-2 border-t border-study-line pt-3">
            <Avatar className="h-6 w-6">
              <AvatarImage
                src={course.author.avatarUrl ?? undefined}
                alt={course.author.displayName}
              />
              <AvatarFallback className="text-xs">
                {(course.author.displayName || 'U').charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
              {course.author.displayName}
            </span>
            <ArrowUpRight aria-hidden="true" size={16} className="shrink-0 text-study-accent" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
