/**
 * 团队列表 mock（默认启用，页面 ?real=1 才走真实接口）
 * ------------------------------------------------------------------
 * 供 TeamList.vue 使用。字段严格对齐页面模板：id / team_name / avatar。
 * 分页结构对齐 /user/team_list 返回：{ data, total, last_page, per_page }。
 * 图片全部本地素材，运行时零原站请求。
 */

const AVATAR = '/img/info/logo.png'

/** 团队列表数据源（5 个团队，头像均本地） */
export const TEAM_LIST = [
  { id: 9001, team_name: '数字起源先锋队', avatar: AVATAR },
  { id: 9002, team_name: '星海收藏联盟', avatar: AVATAR },
  { id: 9003, team_name: '数藏创世公会', avatar: AVATAR },
  { id: 9004, team_name: ' genesis 艺术方阵', avatar: AVATAR },
  { id: 9005, team_name: '潮流数字俱乐部', avatar: AVATAR }
]

/**
 * 按分页/关键词查询团队列表。
 * @param {object} query { page, list_rows, keyword }
 * @returns {{data:Array,total:number,last_page:number,per_page:number}}
 */
export function getTeamList(query = {}) {
  const page = Math.max(1, Number(query.page) || 1)
  const perPage = Math.max(1, Number(query.list_rows) || 20)
  const kw = String(query.keyword || '').trim()
  const filtered = kw ? TEAM_LIST.filter((t) => t.team_name.includes(kw)) : TEAM_LIST
  const total = filtered.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const start = (page - 1) * perPage
  return {
    data: filtered.slice(start, start + perPage),
    total,
    last_page: lastPage,
    per_page: perPage
  }
}
