import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CalendarDays } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { courses } from "@/data/mockData";
import { useEnrollments } from "@/hooks/useEnrollments";

export default function Dashboard() {
  const { user } = useAuth();
  const { isLoading } = useEnrollments();

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-2xl px-4 py-6">
        <section className="mb-7">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <CalendarDays className="h-3.5 w-3.5" />
            Fall 2026
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Hi, {user?.name?.split(" ")[0] || "student"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
            Catch up on your classes and join the conversation.
          </p>
        </section>

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">My courses</h2>
          <span className="text-sm text-muted-foreground">{courses.length} classes</span>
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-sm text-muted-foreground">Loading your courses…</div>
        ) : (
          <div className="space-y-3">
            {courses.map((course) => (
              <Link key={course.id} to={`/course/${course.id}`} className="block rounded-2xl focus-ring">
                <Card className="rounded-2xl border-border shadow-none transition-colors hover:border-primary/40">
                  <CardContent className="flex items-center gap-4 p-4 sm:p-5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-primary">{course.code}</h3>
                      <p className="mt-0.5 truncate text-sm text-foreground">{course.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{course.semester}</p>
                    </div>
                    <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
