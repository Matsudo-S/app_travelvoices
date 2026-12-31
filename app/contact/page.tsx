import Layout from '../components/layout/Layout'
import ContactForm from './ContactForm'
import styles from './contact.module.css'

export default function ContactPage() {
  return (
    <Layout>
      <div className={styles.page}>
        <div className={styles.container}>
          <h1 className={styles.title}>お問い合わせ</h1>
          <div className={styles.card}>
            <ContactForm />
          </div>
        </div>
      </div>
    </Layout>
  )
}
