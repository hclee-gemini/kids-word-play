import { useSyncExternalStore } from 'react';
import { getPlaybackIssue, subscribeToPlaybackIssue } from '../lib/speech';

export function SpeechNotice({ inGame = false }: { inGame?: boolean }) {
  const issue = useSyncExternalStore(subscribeToPlaybackIssue, getPlaybackIssue);
  if (!issue) return null;

  return (
    <p className="speech-notice" role="status">
      {issue === 'blocked'
        ? inGame ? '🔊 버튼을 눌러 단어를 들어 보세요.' : '단어를 다시 눌러 발음을 들어 보세요.'
        : '발음을 재생하지 못했어요. 기기의 텍스트 음성 변환 설정에서 영어 음성을 확인해 주세요.'}
    </p>
  );
}
