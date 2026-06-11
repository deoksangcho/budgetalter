import items from "@/data/budget_items.json";
import type { BudgetItem } from "./types";

export const budgetItems = items as BudgetItem[];

export function getItem(id: number): BudgetItem | undefined {
  return budgetItems.find((i) => i.id === id);
}

/** 세부사업 목록 (엑셀 순서 유지) */
export const bizList: string[] = budgetItems.reduce<string[]>((acc, i) => {
  if (!acc.includes(i.biz)) acc.push(i.biz);
  return acc;
}, []);
