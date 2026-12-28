import Link from "next/link";
import LessonCard from "./components/ui/lesson-card/lesson-card";
import MV from "./components/ui/mv/MV";
import Layout from "./components/layout/Layout";
import HomePrefectureSection from "./components/ui/home-prefecture-section/HomePrefectureSection";
import FVAnimation from "./components/ui/fv-animation/FVAnimation";
import Reveal from "./components/ui/reveal/Reveal";
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import { Database } from "./lib/database.types";
import styles from "./home.module.css";

const getAllLessons = async (): Promise<Database["public"]["Tables"]["lesson"]["Row"][]> => {
  const supabase = createServerComponentClient<Database>({ cookies });
  const { data: lessons } = await supabase.from("lesson").select("*").order("created_at", { ascending: false }).limit(6);
  return lessons ?? [];
};

const themes = [
  { label: "子連れ旅", category: "6_家族（子連れ）" },
  { label: "一人旅", category: "1_1人" },
  { label: "カップル", category: "5_カップル" },
  { label: "食べ歩き", category: "13_食べ歩き" },
  { label: "メジャースポット", category: "15_メジャースポット" },
  { label: "マイナースポット", category: "16_マイナースポット" },
  { label: "節約旅", category: "17_節約" },
  { label: "ゆったり", category: "18_ゆったり" },
  { label: "贅沢旅行", category: "19_贅沢旅行" },
  { label: "車なし", category: "20_車なし" },
  { label: "レンタカー", category: "22_レンタカー" },
];

export default async function Home() {
  const lessons = await getAllLessons();
  return (
    <Layout>
      <FVAnimation />
      <MV />
      <Reveal><section className={styles.values} aria-label="travelvoicesの特徴">
        <div className={styles.valuesInner}>
          <div className={styles.value}><strong>実体験ベース</strong><span>ガイドブックにない本音と失敗談</span></div>
          <div className={styles.value}><strong>費用まで公開</strong><span>宿・移動・食にかかったリアル</span></div>
          <div className={styles.value}><strong>読み方を選べる</strong><span>無料・有料・サブスクに対応</span></div>
          <div className={styles.value}><strong>価格は作者が決める</strong><span>旅の記録を、収入に変えられる</span></div>
        </div>
      </section></Reveal>
      <Reveal><section className={styles.section}>
        <div className={styles.sectionHead}>
          <div>
            <p className={styles.eyebrow}>DISCOVER</p>
            <h2 className={styles.sectionTitle}>旅のスタイルから、<br />先輩を探す。</h2>
            <p className={styles.sectionLead}>行き先が決まっていなくても大丈夫。誰と、どんなふうに旅したいかから、似た旅をした人の記録に出会えます。</p>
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
              <p className={styles.sectionLead}>次の旅のヒントは、実際にその道を歩いた人の言葉の中にあります。</p>
            </div>
            <Link href="/search" className={styles.textLink}>記事一覧へ →</Link>
          </div>
          {lessons.length > 0 ? (
            <div className={styles.storyGrid}>
              {lessons.map((lesson, index) => <LessonCard key={lesson.id} lesson={lesson} index={index} />)}
            </div>
          ) : (
            <div className={styles.empty}>
              <h3 className={styles.emptyTitle}>最初の旅の記録を、ここに。</h3>
              <p className={styles.emptyText}>あなたの旅程、かかった費用、忘れられない景色が、誰かの旅の決め手になります。</p>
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
              <p className={styles.sectionLead}>無料で読者と出会い、有料記事で深い情報を届け、サブスクリプションで継続的に応援してもらえます。価格は、あなた自身で決められます。</p>
            </div>
            <Link href="/price" className={styles.textLink}>料金・収益化を見る →</Link>
          </div>
          <div className={styles.planGrid}>
            <article className={styles.plan}><span className={styles.planNumber}>01 / FREE</span><h3>無料記事</h3><p>旅の概要や写真を公開して、読者と出会うための入口。まずは気軽に、あなたの旅を届けられます。</p><Link href="/create-post">無料で投稿する →</Link></article>
            <article className={styles.plan}><span className={styles.planNumber}>02 / PAID</span><h3>有料記事</h3><p>全行程、実際にかかった費用、予約のコツを販売。導入部分だけを無料公開することもできます。</p><Link href="/create-post">有料記事を作る →</Link></article>
            <article className={styles.plan}><span className={styles.planNumber}>03 / SUBSCRIPTION</span><h3>サブスクリプション</h3><p>月額プランを作り、限定記事や旅の裏側を届ける。好きな旅人を、継続して応援できる仕組みです。</p><Link href="/price">サブスクを始める →</Link></article>
          </div>
          <p className={styles.creatorNote}>投稿は3ステップ。写真と記録を書き、公開方法を選び、価格を設定するだけです。</p>
        </div>
      </section></Reveal>
      <Reveal><section className={styles.final}>
        <p className={styles.eyebrow}>BEGIN YOUR JOURNEY</p>
        <h2 className={styles.finalTitle}><span>あなたの旅には、</span><span>きっと意味がある。</span></h2>
        <p className={styles.finalText}>読むだけでも、書くだけでも。あなたの旅が、ここで誰かとつながります。</p>
        <div className={styles.finalActions}>
          <Link href="/search" className={styles.primaryButton}>旅の記録を探す</Link>
          <Link href="/create-post" className={styles.secondaryButton}>自分の旅を投稿する</Link>
        </div>
      </section></Reveal>
    </Layout>
  );
}
