import styled from '@emotion/styled'

const base = `
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 36px;
  padding: 0 16px;
  border-radius: 24px;
  font-family: var(--font-family);
  font-size: var(--fs-14);
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  -webkit-touch-callout: none;
  touch-action: manipulation;
  user-select: none;
  transition:
    background-color 120ms ease,
    color 120ms ease,
    border-color 120ms ease;

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
`

export const PrimaryButton = styled.button`
  ${base}
  border: 1px solid transparent;
  background-color: var(--brand-teal);
  color: var(--color-white);

  &:hover:not(:disabled) {
    background-color: var(--brand-teal-active);
  }
`

export const SecondaryButton = styled.button`
  ${base}
  border: 1px solid var(--color-border);
  background-color: var(--color-bg-surface);
  color: var(--color-text-primary);

  &:hover:not(:disabled) {
    background-color: var(--color-bg-surface-2);
  }
`

export const GhostButton = styled.button`
  ${base}
  border: none;
  background-color: transparent;
  color: var(--color-primary);

  &:hover:not(:disabled) {
    background-color: var(--color-primary-bg);
  }
`

export const ChipButton = styled.button`
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  border-radius: 999px;
  font-family: var(--font-family);
  font-size: var(--fs-11);
  font-weight: 700;
  line-height: inherit;
  white-space: nowrap;
  border: none;
  background: var(--owner-badge-bg);
  color: var(--owner-badge-fg);
  cursor: pointer;
  transition:
    background-color 120ms ease,
    color 120ms ease;

  &:hover:not(:disabled) {
    background: var(--owner-badge-bg-hover);
  }

  &:focus-visible {
    outline: none;
    box-shadow: var(--owner-focus-ring);
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
`

export const MobileMenuOverlayButton = styled.button`
  position: fixed;
  top: var(--owner-topbar-h);
  left: 0;
  right: 0;
  bottom: 0;
  border: none;
  margin: 0;
  padding: 0;
  background: var(--owner-backdrop);
  z-index: 44;
  cursor: default;
`

export const PaginationIconButton = styled.button`
  border: none;
  background: transparent;
  color: var(--owner-muted);
  font-size: var(--fs-11);
  font-weight: 600;
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-pill);
  cursor: pointer;
  transition: all 0.15s ease;
  font-family: var(--font-family);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  min-height: 28px;

  &:hover:not(:disabled) {
    color: var(--brand-teal);
    background: transparent;
    box-shadow: none;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
`

export const PaginationNumberButton = styled.button`
  border: none;
  background: transparent;
  color: var(--owner-muted);
  font-size: var(--fs-11);
  font-weight: 600;
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-pill);
  cursor: pointer;
  transition: all 0.15s ease;
  font-family: var(--font-family);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  min-height: 28px;

  &:hover:not(:disabled):not([data-active='true']) {
    color: var(--brand-teal);
    background: var(--owner-surface-alt);
  }

  &[data-active='true'] {
    background: var(--brand-navy);
    color: var(--color-white);
  }

  &[data-active='true']:hover:not(:disabled) {
    background: var(--brand-navy);
    color: var(--color-white);
  }

  [data-theme='dark'] &[data-active='true'] {
    background: var(--brand-teal);
    color: var(--color-white);
  }

  [data-theme='dark'] &[data-active='true']:hover:not(:disabled) {
    background: var(--brand-teal);
    color: var(--color-white);
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
`

export const LinkButton = styled.button`
  background: none;
  border: none;
  padding: 0;
  margin: 0;
  font: inherit;
  font-size: var(--fs-12);
  font-weight: 600;
  color: var(--brand-teal);
  cursor: pointer;
  transition: color 0.15s ease;

  &:hover:not(:disabled) {
    color: var(--owner-heading);
  }

  &:focus-visible {
    outline: none;
    box-shadow: var(--owner-focus-ring);
    border-radius: var(--radius-xs);
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
`
