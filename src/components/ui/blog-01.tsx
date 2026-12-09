"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { motion, useInView, useReducedMotion } from "motion/react";

export type BlogPost = {
  id: string;
  coverImage: string | null;
  title: string;
  date: string;
  href: string;
  categoryLabel?: string;
};

type BlogProps = {
  posts: BlogPost[];
  badgeLabel?: string;
  heading?: string;
  description?: string;
};

const Blog = ({
  posts,
  badgeLabel = "Latest",
  heading = "Recent news",
  description = "Explore the latest stories, bold projects, and creative insights from our newsroom — shaping the future of reporting, technology, and storytelling.",
}: BlogProps) => {
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { once: true, amount: 0.15 });
  const reduceMotion = useReducedMotion();

  if (!posts.length) return null;

  // Short, subtle entrance — respects reduced-motion preferences.
  const fadeUp = (delay: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 },
          transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <section ref={sectionRef} className="py-6 md:py-10">
      <div className="flex flex-col gap-8 md:gap-10">
        {/* header */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <motion.div
            {...fadeUp(0)}
            className="flex grow flex-col items-start justify-center gap-3"
          >
            <Badge
              variant={"outline"}
              className="h-7 px-3 py-1 text-sm font-normal"
            >
              {badgeLabel}
            </Badge>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {heading}
            </h2>
          </motion.div>
          <motion.p
            {...fadeUp(0.08)}
            className="max-w-xl text-base leading-relaxed font-normal text-muted-foreground"
          >
            {description}
          </motion.p>
        </div>

        {/* blogs */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {posts.map((value, index) => {
            const formattedDate = new Date(value.date).toLocaleDateString(
              "en-US",
              {
                day: "2-digit",
                month: "long",
                year: "numeric",
              },
            );
            return (
              <motion.div
                key={value.id}
                {...fadeUp(0.1 + index * 0.08)}
                className={index === 0 ? "sm:col-span-2" : ""}
              >
                <Link href={value.href} className="group block">
                  <Card className="rounded-none border-0 p-0 shadow-none ring-0">
                    <CardContent className="flex flex-col gap-4 p-0">
                      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-muted sm:aspect-auto sm:h-80">
                        {value.coverImage ? (
                          <Image
                            src={value.coverImage}
                            alt={value.title}
                            fill
                            priority={index === 0}
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                            className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <span className="text-sm text-muted-foreground">
                              No image
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <p className="text-sm font-normal text-muted-foreground">
                          {formattedDate}
                          {value.categoryLabel
                            ? ` · ${value.categoryLabel}`
                            : ""}
                        </p>
                        <p className="text-xl leading-snug font-semibold text-foreground group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
                          {value.title}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Blog;
