/** 원화 표시 (예: 76,600원) */
export function won(amount: number): string {
  return `${Math.round(amount).toLocaleString('ko-KR')}원`;
}

/** 원화 표시 (부호 포함, 예: -8,000원) */
export function signedWon(amount: number): string {
  return amount === 0 ? '0원' : `${amount < 0 ? '-' : '+'}${won(Math.abs(amount))}`;
}
