import { computed, ref } from "vue";
import { resendVerification } from "./api";
import { useAuth } from "../stores/auth";

/**
 * Estado de confirmação do e-mail e o reenvio do link.
 *
 * Morava solto dentro do `AppShell`, que era o único lugar a mostrar o aviso.
 * Saiu de lá quando a tela de conta passou a mostrar o mesmo estado, porque os
 * dois lugares têm papéis diferentes e o reenvio é o mesmo: a casca avisa de
 * passagem, de qualquer tela, e a tela de conta é onde a pessoa vai conferir de
 * propósito — inclusive para ver que ESTÁ confirmado, que antes não aparecia em
 * lugar nenhum.
 *
 * Estado por chamada, e não de módulo: o padrão do `useAccount`. A casca
 * esconde o próprio aviso na rota da conta (ver `AppShell`), então os dois
 * nunca estão na tela ao mesmo tempo e não têm o que divergir.
 */
export function useEmailVerification() {
	const { user, refreshUser } = useAuth();

	const resending = ref(false);
	const resent = ref(false);

	/**
	 * Os dois estados são explícitos de propósito, em vez de um só negado.
	 *
	 * Enquanto o `restoreSession` não terminou, `user` é `null` e os dois são
	 * `false`. Com um booleano só, a tela anunciaria "não confirmado" por um
	 * instante para todo mundo — inclusive para quem já confirmou.
	 */
	const pending = computed(() => user.value?.emailVerified === false);
	const verified = computed(() => user.value?.emailVerified === true);
	const verifiedAt = computed(() => user.value?.emailVerifiedAt ?? null);

	/**
	 * Pede outro link.
	 *
	 * Falha de envio NÃO vira erro na tela: o aviso continua onde está e tentar
	 * de novo é o próprio botão. Barulho aqui atrapalha quem só queria usar o
	 * app, e a causa real — provedor fora do ar — não é acionável por quem lê.
	 */
	async function resend() {
		resending.value = true;

		try {
			const response = await resendVerification();

			// Já confirmado: reler a conta faz o aviso sumir sozinho, em vez de
			// anunciar um envio que não aconteceu.
			if (response?.emailVerified) await refreshUser();
			else resent.value = true;
		} catch {
			// Silêncio proposital — ver a nota acima.
		} finally {
			resending.value = false;
		}
	}

	return { pending, verified, verifiedAt, resending, resent, resend };
}
