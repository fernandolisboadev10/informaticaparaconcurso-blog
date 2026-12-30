import { APOSTILA_PRICE, APOSTILA_QUESTIONS } from '../../monetização/src/data/apostila';

// Código do país + DDD + número, sem espaços ou pontuação.
export const WHATSAPP_SUPPORT_NUMBER = '5599984912523';

export const whatsAppSupportMessages = {
  site: 'Olá, Fernando! Vim pelo site Informática para Concurso e gostaria de tirar uma dúvida: ',
  apostila: `Olá, Fernando! Estou na página da apostila Cebraspe com ${APOSTILA_QUESTIONS} questões reais, por ${APOSTILA_PRICE}. Antes de comprar, gostaria de saber: `,
  cliente: 'Olá, Fernando! Comprei a apostila Cebraspe pelo Informática para Concurso e preciso de ajuda com: ',
};

export type WhatsAppSupportContext = keyof typeof whatsAppSupportMessages;

export function getWhatsAppSupportUrl(context: WhatsAppSupportContext) {
  return `https://wa.me/${WHATSAPP_SUPPORT_NUMBER}?text=${encodeURIComponent(whatsAppSupportMessages[context])}`;
}
