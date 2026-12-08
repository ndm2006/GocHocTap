import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CourseCover } from '@/components/CourseCover';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ROUTES } from '@/lib/routes';
import type { CourseDto } from '@/types';

export function CourseCard({ course }: { course: CourseDto }) {
  return (
    <Link to={ROUTES.COURSE_DETAIL(course.id)} className="group block h-full">
      <Card className="h-full overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
        <CourseCover course={course} />

        <CardContent className="p-4">
          <h3
            className="mb-2 line-clamp-2 min-h-12 font-semibold text-foreground"
            title={course.title}
          >
            {course.title}
          </h3>

          <p className="line-clamp-2 text-sm text-muted-foreground">{course.description}</p>
          <p className="mt-2 text-xs font-semibold">
            {course.requiresApproval === false ? 'Học công khai' : 'Cần giảng viên duyệt'}
          </p>

          <div className="mt-4 flex items-center gap-2 border-t pt-3">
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
            <ArrowRight aria-hidden="true" size={15} className="shrink-0 text-primary" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
