"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { motion, useInView } from "motion/react";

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
  const isInView = useInView(sectionRef, { once: true, amount: 0.1 });

  if (!posts.length) return null;

  return (
    <section ref={sectionRef} className="py-10 md:py-20">
      <div className="mx-auto max-w-7xl px-4 lg:px-8 xl:px-16">
        <div className="flex flex-col gap-16">
          {/* header */}
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            {/* title */}
            <motion.div
              initial={{ opacity: 0, x: -40 }}
              animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -40 }}
              transition={{ duration: 1, delay: 0.1, ease: "easeInOut" }}
              className="flex grow flex-col items-start justify-center gap-4"
            >
              {/* Badge */}
              <Badge
                variant={"outline"}
                className="h-7 px-3 py-1 text-sm font-normal"
              >
                {badgeLabel}
              </Badge>
              {/* Heading */}
              <h2 className="text-3xl font-semibold text-foreground sm:text-5xl">
                {heading}
              </h2>
            </motion.div>
            {/* description */}
            <motion.p
              initial={{ opacity: 0, x: 40 }}
              animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: 40 }}
              transition={{ duration: 1, delay: 0.1, ease: "easeInOut" }}
              className="max-w-xl text-base font-normal text-muted-foreground"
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
                  initial={{ opacity: 0, y: 40 }}
                  animate={
                    isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }
                  }
                  transition={{
                    duration: 1,
                    delay: index === 0 ? 0.2 : index === 1 ? 0.4 : 0.6,
                    ease: "easeInOut",
                  }}
                  className={index === 0 ? "sm:col-span-2" : ""}
                >
                  <Link
                    href={value.href}
                    className="group flex flex-col gap-5"
                  >
                    <Card className="rounded-none border-0 p-0 shadow-none ring-0">
                      <CardContent className="group flex flex-col gap-5 p-0">
                        <div className="relative aspect-video w-full overflow-hidden sm:aspect-auto sm:h-96">
                          {value.coverImage ? (
                            <Image
                              src={value.coverImage}
                              alt={value.title}
                              fill
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                              unoptimized
                              className="object-cover object-center transition-transform duration-500 ease-in-out group-hover:scale-110"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-muted">
                              <span className="text-sm text-muted-foreground">
                                No image
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-2">
                          <p className="text-base font-normal text-muted-foreground">
                            {formattedDate}
                            {value.categoryLabel
                              ? ` · ${value.categoryLabel}`
                              : ""}
                          </p>
                          <p className="text-2xl font-semibold text-foreground">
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
      </div>
    </section>
  );
};

export default Blog;
