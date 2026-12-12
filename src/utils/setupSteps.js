import { POCKET_MONEY_REWARD_ID } from "../data/rewardsData";

export function getSetupSteps({
  behaviourLogs, achievements, sportsFeedback, rewards, bankAccounts, customEvents,
  familyMembers, pendingInvitations, canInvite
}) {
  const list = value => (Array.isArray(value) ? value : []);
  const hasStar = list(behaviourLogs).length > 0 ||
    list(achievements).length > 0 ||
    list(sportsFeedback).some(entry => Number(entry?.starsAwarded) > 0);
  const hasReward = list(rewards).some(reward => reward.id !== POCKET_MONEY_REWARD_ID);
  const hasPocketMoney = Object.keys(bankAccounts || {}).length > 0;
  const hasEvent = list(customEvents).length > 0;
  const hasFamily = list(familyMembers).length > 1 || pendingInvitations > 0;

  return [
    { key: "star", label: "Give your first star", to: "/stars", done: hasStar },
    { key: "reward", label: "Create your first reward", to: "/settings/rewards", done: hasReward },
    { key: "pocketMoney", label: "Set up a pocket money account", to: "/settings/bank", done: hasPocketMoney },
    { key: "event", label: "Add your first calendar event", to: "/calendar", done: hasEvent },
    ...(canInvite ? [{ key: "invite", label: "Invite a family member", to: "/settings/family", done: hasFamily }] : [])
  ];
}
