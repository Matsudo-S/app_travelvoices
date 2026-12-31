import { render, screen } from '@testing-library/react';
import LessonCard from './lesson-card';
import { Lesson } from '../../../types';

const mockLesson: Lesson = {
  id: 1,
  title: 'テストレッスン',
  description: 'テスト用のレッスンです',
  content: 'テストコンテンツ',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z'
};

describe('LessonCard', () => {
  it('レッスンのタイトルを表示する', () => {
    render(<LessonCard lesson={mockLesson} />);
    expect(screen.getByText('テストレッスン')).toBeInTheDocument();
  });

  it('レッスンの説明を表示する', () => {
    render(<LessonCard lesson={mockLesson} />);
    expect(screen.getByText('テスト用のレッスンです')).toBeInTheDocument();
  });

  it('作者名と投稿日を表示し、プロフィールへ飛べる', () => {
    render(
      <LessonCard
        lesson={{ ...mockLesson, author_id: 'user-1' }}
        author={{ user_id: 'user-1', display_name: '旅する夫婦', avatar_url: null }}
      />,
    );
    expect(screen.getByText('旅する夫婦')).toBeInTheDocument();
    expect(screen.getByText(/2024年1月1日/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /プロフィールを見る/ })).toHaveAttribute(
      'href',
      '/profile/user-1',
    );
  });

  it('作者不明でも表示名未設定で壊れない', () => {
    render(<LessonCard lesson={mockLesson} />);
    expect(screen.getByText('表示名未設定')).toBeInTheDocument();
  });

  it('記事への導線を表示する', () => {
    render(<LessonCard lesson={mockLesson} />);
    expect(screen.getByText(/この旅を読む/)).toBeInTheDocument();
  });
});
