/* ════════════════════════════════════════════════════════════════
   Chat Provider 接口(预留)
   当前使用本地命令引擎(见 commands.ts,零后端)。
   未来接入 LLM 时:实现 ChatProvider 并在 Supabase Edge Function
   中调用模型(密钥经 store_secret_action 存入 Edge Function 密文,
   前端仅调用自己的 Edge Function,勿在浏览器直连模型)。
   ════════════════════════════════════════════════════════════════ */

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
}

export interface ChatProvider {
  /** 供应商名,如 "local-commands" / "claude-edge" */
  readonly name: string;
  /** 是否可用(未配置密钥时返回 false) */
  isAvailable(): boolean;
  /** 生成回复;不可用时抛错由调用方降级到本地命令 */
  respond(history: ChatMessage[]): Promise<string>;
}

/** 当前实现:本地命令引擎(可被上方语义对话替换,无密钥可用) */
export const localProvider: ChatProvider = {
  name: "local-commands",
  isAvailable: () => true,
  async respond() {
    throw new Error("local provider 由 ChatPanel 直接调用 parseCommand,不走 respond()");
  },
};

/**
 * 未来 Edge 方案(占位,勿启用):
 * const edgeProvider: ChatProvider = {
 *   name: "llm-edge",
 *   isAvailable: () => !!import.meta.env.VITE_SUPABASE_URL,
 *   async respond(history) {
 *     const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`, {...});
 *     return (await res.json()).reply as string;
 *   },
 * };
 */