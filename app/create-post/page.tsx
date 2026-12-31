import Layout from '../components/layout/Layout'
import PostEditor from './PostEditor'
import styles from './create-post.module.css'

export default function CreatePostPage() {
  return (
    <Layout>
      <div className={styles.page}>
        <div className={styles.container}>
          <p className={styles.eyebrow}>CREATE</p>
          <h1 className={styles.title}>記事作成</h1>
          <p className={styles.lead}>
            旅の記録を書き、無料か有料かを選びましょう。有料の場合は50円単位で最大1,000円まで設定できます。
          </p>
          <PostEditor />
        </div>
      </div>
    </Layout>
  )
}
