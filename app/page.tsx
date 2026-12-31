import Link from "next/link";
import LessonCard from "./components/ui/lesson-card/lesson-card";
import MV from "./components/ui/mv/MV";
import Layout from "./components/layout/Layout";
import HomePrefectureSection from "./components/ui/home-prefecture-section/HomePrefectureSection";
import FVAnimation from "./components/ui/fv-animation/FVAnimation";
import Reveal from "./components/ui/reveal/Reveal";
import { createClient } from '@/lib/supabase/server'
import { fetchAuthors } from '@/lib/authors'
import { Database } from "./lib/database.types";
import styles from "./home.module.css";

const getAllLessons = async () => {
  const supabase = await createClient();
  const { data: posts } = await supabase.from("post").select("id, title, description, price, created_at, author_id").order("created_at", { ascending: false }).limit(6);
  const lessons = posts ?? [];
  const authors = await fetchAuthors(supabase, lessons.map((post) => post.author_id));
  return { lessons, authors };
};

const themes = [
  { label: "子連れ旅", category: "6_家族（子連れ）" },
  { label: "一人旅", category: "1_1人" },
  { label: "カップル", category: "5_カップル" },
  { label: "食べ歩き", category: "13_食べ歩き" },
  { label: "定番スポット", category: "15_メジャースポット" },
  { label: "穴場スポット", category: "16_マイナースポット" },
  { label: "節約旅", category: "17_節約" },
  { label: "ゆったり旅", category: "18_ゆったり" },
  { label: "贅沢旅行", category: "19_贅沢旅行" },
  { label: "車なし旅", category: "20_車なし" },
  { label: "レンタカー旅", category: "22_レンタカー" },
];

export default async function Home() {
  const { lessons, authors } = await getAllLessons();
  return (
    <Layout>
      <FVAnimation />
      <MV />
      <Reveal><section className={styles.values} aria-label="travelvoicesの特徴">
        <div className={styles.valuesInner}>
          <div className={styles.value}><strong>実体験をもとに</strong><span>ガイドブックにはない、良かった点も失敗談も</span></div>
          <div className={styles.value}><strong>かかった費用まで</strong><span>宿・移動・食事の実際の金額</span></div>
          <div className={styles.value}><strong>読み方を選べる</strong><span>無料・有料・月額プランに対応</span></div>
          <div className={styles.value}><strong>価格は作者が決める</strong><span>旅の記録を収入につなげられる</span></div>
        </div>
      </section></Reveal>
      <Reveal><section className={styles.section}>
        <div className={styles.sectionHead}>
          <div>
            <p className={styles.eyebrow}>DISCOVER</p>
            <h2 className={styles.sectionTitle}>旅のスタイルから、<br />記事を探す。</h2>
            <p className={styles.sectionLead}>行き先が決まっていなくても大丈夫です。誰と、どのように旅したいかを選ぶと、似た旅をした人の記録が見つかります。</p>
          </div>
          <Link href="/search" className={styles.textLink}>すべての記事を探す →</Link>
        </div>
        <div className={styles.themes}>
          {themes.map((theme) => (
            <Link key={theme.category} href={`/search?category=${encodeURIComponent(theme.category)}`} className={styles.theme}>{theme.label}</Link>
          ))}
        </div>
      </section></Reveal>
      <Reveal><section className={styles.stories}>
        <div className={styles.section}>
          <div className={styles.sectionHead}>
            <div>
              <p className={styles.eyebrow}>NEW STORIES</p>
              <h2 className={styles.sectionTitle}>新しい旅の記録</h2>
              <p className={styles.sectionLead}>次の旅のヒントは、実際に訪れた人の記録の中にあります。</p>
            </div>
            <Link href="/search" className={styles.textLink}>記事一覧へ →</Link>
          </div>
          {lessons.length > 0 ? (
            <div className={styles.storyGrid}>
              {lessons.map((lesson, index) => (
                <LessonCard key={lesson.id} lesson={lesson} index={index}
                  author={lesson.author_id ? authors.get(lesson.author_id) ?? null : null} />
              ))}
            </div>
          ) : (
            <div className={styles.empty}>
              <h3 className={styles.emptyTitle}>最初の旅の記録を投稿してみませんか。</h3>
              <p className={styles.emptyText}>旅程やかかった費用、忘れられない景色は、次に旅する人の参考になります。</p>
              <Link href="/create-post" className={styles.primaryButton}>自分の旅を投稿する</Link>
            </div>
          )}
        </div>
      </section></Reveal>
      <Reveal><HomePrefectureSection /></Reveal>
      <Reveal><section className={styles.creator}>
        <div className={styles.creatorInner}>
          <div className={styles.sectionHead}>
            <div>
              <p className={styles.eyebrow}>FOR CREATORS</p>
              <h2 className={styles.sectionTitle}>旅の記録を、<br />収入に変えよう。</h2>
              <p className={styles.sectionLead}>無料記事で読者と出会い、有料記事では詳しい情報を届けられます。月額サブスクリプションなら、読者から継続的な応援も受けられます。有料記事の価格は、作者自身が決められます。</p>
            </div>
            <Link href="/price" className={styles.textLink}>料金と収益の仕組みを見る →</Link>
          </div>
          <div className={styles.planGrid}>
            <article className={styles.plan}><span className={styles.planNumber}>01 / FREE</span><h3>無料記事</h3><p>旅の概要や写真を無料で公開できます。まずは気軽に投稿して、読者にあなたの旅を知ってもらいましょう。</p><Link href="/create-post">無料で投稿する →</Link></article>
            <article className={styles.plan}><span className={styles.planNumber}>02 / PAID</span><h3>有料記事</h3><p>旅程や実際にかかった費用、予約のポイントなど、詳しい情報を有料で公開できます。冒頭だけを無料で読める形にもできます。</p><Link href="/create-post">有料記事を作る →</Link></article>
            <article className={styles.plan}><span className={styles.planNumber}>03 / SUBSCRIPTION</span><h3>サブスクリプション</h3><p>月額プランを用意して、限定記事や旅の裏側を届けられます。読者は、好きな作者を継続して応援できます。</p><Link href="/price">月額プランを作る →</Link></article>
          </div>
          <p className={styles.creatorNote}>投稿は3つのステップです。記録を書き、公開方法を選び、必要に応じて価格を設定します。</p>
        </div>
      </section></Reveal>
      <Reveal><section className={styles.final}>
        <p className={styles.eyebrow}>BEGIN YOUR JOURNEY</p>
        <h2 className={styles.finalTitle}><span>あなたの旅には、</span><span>きっと意味がある。</span></h2>
        <p className={styles.finalText}>読むだけでも、投稿するだけでも大丈夫です。あなたの旅の記録が、誰かの次の旅につながります。</p>
        <div className={styles.finalActions}>
          <Link href="/search" className={styles.primaryButton}>旅の記録を探す</Link>
          <Link href="/create-post" className={styles.secondaryButton}>自分の旅を投稿する</Link>
        </div>
      </section></Reveal>
    </Layout>
  );
}
