import FadeIn from "@/components/animations/FadeIn";

type PageHeroProps = {
  badge: string;
  title: string;
  description: string;
};

export default function PageHero({
  badge,
  title,
  description,
}: PageHeroProps) {
  return (
    <div className="mb-10">
      <FadeIn delay={0.02}>
        <div className="inline-flex rounded-full bg-accent px-4 py-2 text-sm text-accent-foreground">
          {badge}
        </div>
      </FadeIn>

      <FadeIn delay={0.06}>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight md:text-5xl">
          {title}
        </h1>
      </FadeIn>

      <FadeIn delay={0.1}>
        <p className="mt-4 max-w-2xl text-base leading-8 text-muted-foreground md:text-lg">
          {description}
        </p>
      </FadeIn>
    </div>
  );
}