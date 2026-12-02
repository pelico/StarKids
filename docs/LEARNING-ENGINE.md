# 学习引擎架构（Learning Engine）

> 核心理念：套着游戏的壳，实际是学习追踪系统。题目与游戏解耦，游戏只是"消费方"。

## 三层架构

```
内容层（一套题库）          学习引擎（策略中枢）           游戏层（多个壳）
Subject 科目                按薄弱度加权出题              换装小课堂
KnowledgePoint 知识点树      已掌握内容收益递减（防刷星）    口算竞速（未来）
Question 题目挂知识点         答题回流更新熟练度            单词听写（未来）
MasteryState 熟练度档案       输出三科薄弱点报告            …任意新游戏
```

## 数据模型

| 模型 | 说明 |
|---|---|
| `Subject` | 科目（cognition 综合认知 / math / chinese / english），key 唯一 |
| `KnowledgePoint` | 知识点，`key` 兼容旧 knowledgeTag 格式（如 `math:counting-10`），`grade`=建议起始年龄（3-9） |
| `Question` | `kpId` 挂知识点（可空=未分类），`gameModuleId` 可空（null=通用题库题），`reviewStatus` approved/pending，`source` seed/parent/import |
| `MasteryState` | 每孩子×每知识点：mastery 0-100、attempts/correct、avgTimeMs（EMA）、status |

## 熟练度规则（`src/lib/learning/engine.ts`）

- 答对：`+8 + (difficulty-1)*2`（难度 1-5 → +8~16），连对≥3 额外 ×1.5，上限 100
- 答错：`-10`；**已掌握（≥80）答错 ×0.6 大幅回退** → 自动回到"巩固中"，收益恢复
- 状态阈值：`<40 learning / 40-79 consolidating / ≥80 mastered`

## 防刷星收益规则

| 答题前状态 | 答对收益 |
|---|---|
| learning / consolidating | 2★（连对≥3 再 +1★） |
| **mastered** | **0★**（答对也没星，前端提示去挑战新内容；答错则 mastery 回退、收益自动恢复） |

## 出题策略

题池 = 游戏专属题 + 通用题库题（`isActive && reviewStatus==='approved'`）。按孩子熟练度分桶：

**70% 薄弱（mastery 升序优先）+ 20% 巩固 + 10% 新知识**；某桶缺货按 weak→mid→new→mastered 顺位补齐。

## 家长端

- `/admin/questions` 题库管理：筛选（科目/知识点/状态/关键词）、审核通过、启停、新增（自建题默认 pending，审核后才下发）、删除
- `/admin/learning` 学习报告：三科知识点掌握条（橙<40/蓝<80/绿≥80）、正确率、建议关注列表

## 分阶段状态

- ✅ Phase 1a：数据层 + 题目迁移挂 KP + 答题回流写熟练度
- ✅ Phase 1b：加权出题 + 收益挂钩熟练度
- ✅ Phase 1c：家长端题库管理 + 学习报告
- ⏳ Phase 2：孩子端技能树可视化、题库批量导入（JSON/Excel）、语文英语题目内容填充、按教材版本（人教版等）组织 KP 树
- ⏳ Phase 3：间隔重复（遗忘曲线复习提醒）、难度自适应（答对连跳难度）

## 兼容性说明

- `Question.knowledgeTag` 保留（= kp.key），旧数据/旧代码不破坏；`kpId` 为空时引擎按 tag 兜底映射
- `seed.ts` 幂等 upsert KP；`seed-games.ts` 重建题库时挂 kpId（**注意：正式使用后需改为 upsert，避免级联清空答题记录**）
- 引擎断言测试：`tests/engine-assert.ts`（`npx tsx tests/engine-assert.ts`）
