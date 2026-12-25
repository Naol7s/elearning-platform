
import {
  BookOpen,
  Code2,
  GraduationCap,
  Target,
  Users,
  Award,
  Lightbulb,
  Rocket,
} from "lucide-react";

const features = [
  {
    icon: Code2,
    title: "Hands-On Coding",
    description:
      "Practice programming through coding exercises and practical learning activities.",
  },
  {
    icon: BookOpen,
    title: "Structured Courses",
    description:
      "Follow organized lessons that help you build knowledge step by step.",
  },
  {
    icon: Target,
    title: "Track Your Progress",
    description:
      "Monitor your learning progress, quiz results, and coding achievements.",
  },
  {
    icon: Award,
    title: "Recognize Your Growth",
    description:
      "Build your skills and work toward meaningful learning achievements and take certificate.",
  },
];

export default function About() {
  return (
    <div className="bg-background text-foreground">

      {/* Mission */}
      <section className="mx-auto grid max-w-7xl gap-12 px-6 py-20 md:grid-cols-2 md:items-center">
        <div>
          <p className="font-semibold uppercase tracking-wider text-emerald-600">
            About us
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Making programming education accessible to everyone through online teacher
          </h2>

          <p className="mt-6 leading-8 text-muted-foreground">
            Our mission is to provide learners with an effective environment
            where they can understand programming concepts and practice through our codeEditor and develop confidence to solve problem.
            problems.
          </p>

          <p className="mt-4 leading-8 text-muted-foreground">
            We believe learning to code should be an active experience.
            That's why LearnTech combines lessons, coding exercises,
            quizzes, and learning progress tools in one platform that suitable for students.
          </p>
        </div>

        <div className="rounded-3xl border bg-card p-8 shadow-sm">
          <div className="grid grid-cols-2 gap-5">
            {[
              { icon: GraduationCap, title: "Learn", text: "Build knowledge" },
              { icon: Code2, title: "Practice", text: "Write real code" },
              { icon: Target, title: "Improve", text: "Measure progress" },
              { icon: Rocket, title: "Grow", text: "Develop your skills" },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-muted/60 p-5"
                >
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                    <Icon size={23} />
                  </div>

                  <h3 className="font-bold">{item.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {item.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-muted/40 px-6 py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="font-semibold uppercase tracking-wider text-emerald-600">
              Why LearnTech?
            </p>

            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
              Everything you need to grow as a developer and programmer
            </h2>

            <p className="mt-4 text-muted-foreground">
              A learning experience designed to help you move from
              understanding concepts to applying your skills.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border bg-card p-6 transition-all hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                    <Icon size={25} />
                  </div>

                  <h3 className="text-lg font-bold">
                    {feature.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Learning Community */}
      <section className="mx-auto max-w-5xl px-6 py-20 text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
          <Users size={30} />
        </div>

        <h2 className="text-3xl font-bold sm:text-4xl">
          Start building your future with code
        </h2>

        <p className="mx-auto mt-5 max-w-2xl leading-8 text-muted-foreground">
          Whether you are beginning your programming journey or improving
          your existing skills, LearnTech provides a place to learn,
          practice, and keep moving forward.
        </p>
      </section>
    </div>
  );
}
