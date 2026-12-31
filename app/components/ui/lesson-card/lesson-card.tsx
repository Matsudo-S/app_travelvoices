import Link from "next/link";
import { Lesson } from "../../../types";
import styles from "./lesson-card.module.css";

interface LessonCardProps {
  lesson: Lesson;
  index?: number;
}

export default function LessonCard({ lesson, index = 0 }: LessonCardProps) {
  const date = lesson.created_at
    ? new Intl.DateTimeFormat("ja-JP", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }).format(new Date(lesson.created_at))
    : null;

  return (
    <Link href={`/lesson/${lesson.id}`} className={styles.link}>
      <article className={styles.lessonCard}>
        <div className={styles.meta}>
          <span>{String(index + 1).padStart(2, "0")}</span>
          {date && <time dateTime={lesson.created_at}>{date}</time>}
        </div>
        <h3 className={styles.title}>{lesson.title || "無題の旅"}</h3>
        <p className={styles.description}>
          {lesson.description || "行った人の言葉で綴る、旅の記録。"}
        </p>
        <span className={styles.readMore}>{lesson.price && lesson.price > 0 ? `有料・${lesson.price.toLocaleString('ja-JP')}円` : '無料'}　この旅を読む →</span>
      </article>
    </Link>
  );
}
