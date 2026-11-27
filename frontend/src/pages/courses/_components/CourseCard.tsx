import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ROUTES } from '@/lib/routes';
import type { CourseDto } from '@/types';

export function CourseCard({ course }: { course: CourseDto }) {
  return (
    <Link to={ROUTES.COURSE_DETAIL(course.id)} className="group block">
      <Card className="h-full overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
        {/* Thumbnail */}
        <div className="aspect-video overflow-hidden bg-muted">
          <div className="flex h-full items-center justify-center">
            <BookOpen size={32} className="text-muted-foreground" />
          </div>
        </div>

        <CardContent className="p-4">
          <Badge variant="secondary" className="mb-2">
            Đã xuất bản
          </Badge>

          <h3 className="mb-2 line-clamp-2 font-semibold text-foreground">{course.title}</h3>

          <p className="line-clamp-2 text-sm text-muted-foreground">{course.description}</p>

          <div className="mt-3 flex items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarImage
                src={course.author.avatarUrl ?? undefined}
                alt={course.author.displayName}
              />
              <AvatarFallback className="text-xs">
                {(course.author.displayName || 'U').charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs text-muted-foreground">{course.author.displayName}</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
