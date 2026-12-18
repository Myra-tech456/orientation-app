import { supabase } from './supabaseClient'

const KEY = 'orientation_code'

export const getStoredCode = () => localStorage.getItem(KEY)
export const storeCode = (code) => localStorage.setItem(KEY, code)
export const clearCode = () => localStorage.removeItem(KEY)

async function rpc(name, args) {
  const { data, error } = await supabase.rpc(name, args)
  if (error) {
    const err = new Error(error.message)
    err.code = 'NETWORK'
    throw err
  }
  if (data && data.ok === false) {
    const err = new Error(data.error || 'ERROR')
    err.code = data.error
    throw err
  }
  return data
}

export const login = (code) => rpc('app_login', { p_code: code })
export const giveConsent = (code) => rpc('app_give_consent', { p_code: code })
export const fetchAnswers = (code) => rpc('app_get_answers', { p_code: code })
export const deleteMyData = (code) => rpc('app_delete_my_data', { p_code: code })

export const saveAnswer = (code, questionId, draft) =>
  rpc('app_save_answer', {
    p_code: code,
    p_question_id: questionId,
    p_choices: draft.choices,
    p_scale: draft.scale,
    p_dont_know: draft.dontKnow,
    p_justification: draft.justification,
  })
