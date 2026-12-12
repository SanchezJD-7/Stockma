import styled from '@emotion/styled'
import { keyframes } from '@emotion/react'

const slideIn = keyframes`
  from { opacity: 0; transform: translateX(120%); }
  to { opacity: 1; transform: translateX(0); }
`

const slideInTop = keyframes`
  from { opacity: 0; transform: translateY(-120%); }
  to { opacity: 1; transform: translateY(0); }
`

const slideOut = keyframes`
  from { opacity: 1; transform: translateX(0); }
  to { opacity: 0; transform: translateX(120%); }
`

const slideOutTop = keyframes`
  from { opacity: 1; transform: translateY(0); }
  to { opacity: 0; transform: translateY(-120%); }
`

const shrink = keyframes`
  from { transform: scaleX(1); }
  to { transform: scaleX(0); }
`

export const Viewport = styled.div`
  position: fixed;
  top: calc(var(--owner-topbar-h, 64px) + 16px);
  right: 0;
  z-index: 20000;
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: min(400px, 100vw);
  pointer-events: none;

  @media (max-width: 499px) {
    top: max(65px, env(safe-area-inset-top));
    left: 0;
    right: 0;
    width: 100vw;
    max-width: 100vw;
    gap: 0;
  }
`

export const ToastItem = styled.div<{ $closing: boolean }>`
  pointer-events: auto;
  animation: ${slideIn} 220ms ease-out;

  &.toast-item--closing {
    animation: ${slideOut} 220ms ease-in forwards;
  }

  @media (max-width: 499px) {
    animation: ${slideInTop} 220ms ease-out;

    &.toast-item--closing {
      animation: ${slideOutTop} 220ms ease-in forwards;
    }
  }
`

export const ToastCard = styled.div`
  overflow: hidden;
  border-radius: 8px 0 0 8px;
  box-shadow: var(--color-shadow-lg);
  background: var(--color-bg-surface);

  & .MuiAlert-root {
    border-radius: 8px 0 0 8px;
  }

  & .MuiAlert-root .MuiAlert-message > span[aria-hidden='true'] {
    display: none;
  }

  @media (max-width: 499px) {
    border-radius: 0;

    & .MuiAlert-root {
      border-radius: 0;
    }

    & .MuiAlert-icon {
      display: none;
    }

    & .MuiAlert-message {
      width: 100%;
      text-align: center;
    }
  }
`

export const ProgressTrack = styled.div<{ $severity: 'error' | 'success' | 'warning' | 'info' }>`
  width: 100%;
  height: 3px;
  background: ${({ $severity }) =>
    $severity === 'error'
      ? 'var(--color-tint-red)'
      : $severity === 'warning'
        ? 'var(--color-tint-yellow)'
        : $severity === 'success'
          ? 'var(--color-tint-green)'
          : 'var(--color-tint-accent)'};
`

export const ProgressBar = styled.div<{ $durationMs: number; $closing: boolean }>`
  width: 100%;
  height: 100%;
  transform-origin: left center;
  animation: ${shrink} ${({ $durationMs }) => $durationMs}ms linear forwards;
  animation-play-state: ${({ $closing }) => ($closing ? 'paused' : 'running')};

  &.toast-progress--error {
    background: var(--status-red);
  }
  &.toast-progress--warning {
    background: var(--status-yellow);
  }
  &.toast-progress--info {
    background: var(--brand-teal);
  }
  &.toast-progress--success {
    background: var(--status-green);
  }
`
