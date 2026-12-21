import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Badge, EmptyState, LoadingState, PageMeta } from '@common/components';
import { ENROLLMENT_STATUS, ROUTES } from '@common/constants';
import { LessonActionCard } from './components/LessonActionCard';
import { PlayerSidebar } from './components/PlayerSidebar';
import { VideoStage } from './components/VideoStage';
import { useLearningPlayer } from './hooks/useLearningPlayer';

export function LearningPlayerPage() {
  const { courseId } = useParams();
  const vm = useLearningPlayer(courseId);

  if (vm.loading) return <LoadingState message="Đang mở không gian học tập..." paddingTop={64} />;
  if (!vm.course || !vm.progress) {
    return (
      <div className="container page-section">
        <EmptyState
          title="Bạn chưa có quyền truy cập khóa học này"
          description="Hãy đăng ký khóa học trước khi vào phòng học video."
          action={
            <Link to={courseId ? ROUTES.courseDetail(courseId) : ROUTES.HOME} className="btn btn-primary btn-sm">
              Về trang khóa học
            </Link>
          }
        />
      </div>
    );
  }

  const isCompleted = vm.progress.enrollmentStatus === ENROLLMENT_STATUS.COMPLETED;

  return (
    <div className="container" style={{ paddingTop: 20, paddingBottom: 48 }}>
      <PageMeta title={vm.activeLesson ? vm.activeLesson.title : vm.course.title} />
      <div className="between" style={{ marginBottom: 16 }}>
        <Link to={ROUTES.courseDetail(vm.course.id)} className="btn btn-ghost btn-sm" style={{ paddingLeft: 4 }}>
          <ArrowLeft size={16} /> {vm.course.title}
        </Link>
        <div className="row">
          <Badge tone={isCompleted ? 'success' : 'brand'}>
            {isCompleted ? 'Đã hoàn thành khóa học' : 'Đang học'}
          </Badge>
          <span className="text-sm muted">
            {vm.progress.completedLessons}/{vm.progress.totalLessons} bài ({vm.progress.completionRate}%)
          </span>
        </div>
      </div>

      <div className="player-layout">
        <div>
          <VideoStage
            videoRef={vm.videoRef}
            videoLoading={vm.videoLoading}
            playData={vm.playData}
            onLoadedMetadata={vm.handleLoadedMetadata}
            onPlay={vm.handlePlayAttempt}
            onPause={vm.handlePause}
            onEnded={vm.handleEnded}
            onError={vm.handleVideoError}
            onRestart={vm.handleRestart}
          />
          {vm.activeLesson && (
            <LessonActionCard
              lesson={vm.activeLesson}
              totalLessons={vm.course.lessons.length}
              progress={vm.activeProgress}
              playData={vm.playData}
              saving={vm.saving}
              lastSyncedAt={vm.lastSyncedAt}
              hasPrev={Boolean(vm.prevLesson)}
              hasNext={Boolean(vm.nextLesson)}
              onSave={vm.handleSaveNow}
              onMockComplete={vm.handleMockComplete}
              onPrev={() => vm.prevLesson && vm.selectLesson(vm.prevLesson.id)}
              onNext={() => vm.nextLesson && vm.selectLesson(vm.nextLesson.id)}
            />
          )}
        </div>

        <PlayerSidebar
          course={vm.course}
          progress={vm.progress}
          progressMap={vm.progressMap}
          activeLessonId={vm.activeLessonId}
          onSelectLesson={vm.selectLesson}
        />
      </div>
    </div>
  );
}
