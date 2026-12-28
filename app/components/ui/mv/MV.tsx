'use client'

import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, Pagination, Navigation } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/pagination'
import 'swiper/css/navigation'
import styles from './mv.module.css'
import shinjiko from '../../../assets/images/mv/mv_shinjiko_shimane.jpg'
import izumotaisha from '../../../assets/images/mv/mv_izumotaisha_shimane.jpg'
import otaruCanal from '../../../assets/images/mv/mv_otatuundga_hokkaido.jpg'
import matsueCastle from '../../../assets/images/mv/mv_matsuejo_shimane.jpg'

const MV = () => {
  const swiperRef = useRef<{ swiper: any } | null>(null)
  const introRef = useRef<HTMLElement | null>(null)
  const [introVisible, setIntroVisible] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const element = introRef.current
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIntroVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.25 }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const images = [
    {
      src: otaruCanal.src,
      alt: '小樽運河',
      title: '小樽運河',
      description: '北海道'
    },
    {
      src: izumotaisha.src,
      alt: '出雲大社',
      title: '出雲大社',
      description: '島根県'
    },
    {
      src: matsueCastle.src,
      alt: '松江城',
      title: '松江城',
      description: '島根県'
    },
    {
      src: shinjiko.src,
      alt: '宍道湖',
      title: '宍道湖',
      description: '島根県'
    }
  ]

  // ループ用にスライドを複製（slidesPerView: 1.5で安定したループのため）
  const duplicatedImages = [...images, ...images]

  const handleSlideClick = (title: string, description: string) => {
    const params = new URLSearchParams()
    params.set('prefecture', description) // 都道府県
    params.set('keyword', title) // フリーキーワード
    router.push(`/search?${params.toString()}`)
  }

  return (
    <>
    <section className={styles.mv}>
      <Swiper
        ref={swiperRef}
        modules={[Autoplay, Pagination, Navigation]}
        spaceBetween={0}
        slidesPerView={1.5}
        centeredSlides={true}
        loop={true}
        speed={4000}
        autoplay={{
          delay: 6000,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        }}
        navigation={true}
        className="mv-swiper"
        initialSlide={0}
        breakpoints={{
          320: {
            slidesPerView: 1,
            centeredSlides: true,
          },
          768: {
            slidesPerView: 1.5,
            centeredSlides: true,
          },
        }}
      >
        {duplicatedImages.map((image, index) => (
          <SwiperSlide key={index}>
            <div className={styles.slide__content}>
              <img
                src={image.src}
                alt={image.alt}
                className={styles.slide__image}
                loading="lazy"
              />
              <div className={styles.slide__overlay}>
                <button
                  type="button"
                  className={styles.slide__text}
                  onClick={() => handleSlideClick(image.title, image.description)}
                  aria-label={`${image.description}・${image.title}の旅記事を探す`}
                >
                  <span className={styles.slide__eyebrow}>DESTINATION</span>
                  <span className={styles.slide__title}>{image.title}</span>
                  <span className={styles.slide__description}>{image.description}の記録を見る →</span>
                </button>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
    <section
      ref={introRef}
      className={`${styles.intro} ${introVisible ? styles.introVisible : ''}`}
      aria-label="travelvoicesについて"
    >
      <div className={styles.heroCopy}>
        <p className={styles.heroEyebrow}>TRAVEL STORIES, BY REAL TRAVELERS</p>
        <h1 className={styles.heroTitle}>
          <span>あなたの旅には、</span>
          <span>きっと意味がある。</span>
        </h1>
        <p className={styles.heroLead}>
          実際に旅した人が書く、宿・食事・移動・費用の記録です。
          無料記事で出会い、有料記事で詳しく知り、月額プランで作者を応援できます。
        </p>
        <div className={styles.heroActions}>
          <Link href="/search" className={styles.heroPrimary}>旅の記録を読む</Link>
          <Link href="/create-post" className={styles.heroSecondary}>自分の旅を投稿する</Link>
        </div>
        <p className={styles.heroNote}>無料記事 ／ 作者が価格を決める有料記事 ／ 月額サブスクリプション</p>
      </div>
    </section>
    </>
  )
}

export default MV
