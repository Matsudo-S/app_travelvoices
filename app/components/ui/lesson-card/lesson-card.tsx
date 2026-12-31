import Link from "next/link";
import { Lesson } from "../../../types";
import { formatPostDate, type AuthorProfile } from "../../../lib/authors";
import { categoryLabel, formatRating } from "../../../lib/categories";
import styles from "./lesson-card.module.css";

interface LessonCardProps {
  lesson: Lesson;
  index?: number;
  author?: AuthorProfile | null;
}

export default function LessonCard({ lesson, index = 0, author = null }: LessonCardProps) {
  const date = formatPostDate(lesson.created_at);
  const authorId = author?.user_id ?? lesson.author_id ?? null;
  const authorName = author?.display_name?.trim() || "表示名未設定";

  const authorInner = (
    <>
      {author?.avatar_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={author.avatar_url} alt="" className={styles.authorAvatar} />
      ) : (
        <span className={styles.authorAvatarFallback} aria-hidden="true">
          {authorName.slice(0, 1)}
        </span>
      )}
      <span className={styles.authorName}>{authorName}</span>
    </>
  );

  return (
    <article className={styles.lessonCard}>
      <div className={styles.meta}>
        <span>{String(index + 1).padStart(2, "0")}</span>
        {date && <time dateTime={lesson.created_at}>{date}</time>}
      </div>
      <Link href={`/lesson/${lesson.id}`} className={styles.articleLink}>
        <h3 className={styles.title}>{lesson.title || "無題の旅"}</h3>
        <p className={styles.description}>
          {lesson.description || "行った人の言葉で綴る、旅の記録。"}
        </p>
      </Link>
      {(formatRating(lesson.rating_avg, lesson.rating_count) ||
        (lesson.categories?.length ?? 0) > 0 ||
        (lesson.prefectures?.length ?? 0) > 0) && (
        <div className={styles.tags}>
          {formatRating(lesson.rating_avg, lesson.rating_count) && (
            <span className={styles.rating}>{formatRating(lesson.rating_avg, lesson.rating_count)}</span>
          )}
          {lesson.prefectures?.map((pref) => (
            <Link key={pref} href={`/search?prefecture=${encodeURIComponent(pref)}`} className={styles.tag}>{pref}</Link>
          ))}
          {lesson.categories?.map((cat) => (
            <Link key={cat} href={`/search?category=${encodeURIComponent(cat)}`} className={styles.tag}>{categoryLabel(cat)}</Link>
          ))}
        </div>
      )}
      <div className={styles.cardFooter}>
        {authorId ? (
          <Link
            href={`/profile/${authorId}`}
            className={styles.author}
            aria-label={`${authorName}のプロフィールを見る`}
          >
            {authorInner}
          </Link>
        ) : (
          <span className={styles.author}>{authorInner}</span>
        )}
        <Link href={`/lesson/${lesson.id}`} className={styles.readMore}>
          {lesson.price && lesson.price > 0
            ? `有料・${lesson.price.toLocaleString("ja-JP")}円`
            : "無料"}
          　この旅を読む →
        </Link>
      </div>
    </article>
  );
}
