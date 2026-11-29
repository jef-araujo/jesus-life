/**
 * Quiz de memorização dos lugares, da ordem e dos relatos.
 * Quem chama passa os acontecimentos já lidos de `@/lib/events`.
 * Não há segundo relato, placar público, nem pedido de rede.
 */
export {
  buildRound,
  placeCaution,
  poolFor,
  revealedEventId,
  shuffledOrder,
  shuffle,
} from "./questions";
export type { QuizMode, QuizQuestion, QuizScope, RandomSource } from "./questions";
