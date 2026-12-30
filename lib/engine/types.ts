import type { ModelSpec } from '../research-data';
export type ChatMessage = {role:'system'|'user'|'assistant'|'tool';content:string;name?:string};
export type RuntimeMode='simulation'|'hybrid'|'live';
export interface Policy {lambda:number; mu:number; budgetUsd:number; spentUsd:number; maxLatencyMs:number; cacheThreshold:number; cascade:boolean; cascadeThreshold:number; piiLocalOnly:boolean; onlineLearning:boolean; maxOutputTokens:number;}
export const DEFAULT_POLICY:Policy={lambda:.3,mu:.08,budgetUsd:1,spentUsd:0,maxLatencyMs:8000,cacheThreshold:.94,cascade:false,cascadeThreshold:.64,piiLocalOnly:true,onlineLearning:true,maxOutputTokens:512};
export interface Features { vector:number[];complexity:number;reasoning:number;codeDensity:number;mathDensity:number;drift:number;contextTokens:number;}
export interface ScoredModel {model:ModelSpec;probability:number;normalizedCost:number;costUsd:number;latencyMs:number;utility:number;eligible:boolean;reason?:string;}
export interface RouteDecision {selected:ScoredModel|null;candidates:ScoredModel[];piiDetected:boolean;piiTypes:string[];budgetExhausted:boolean;features:Features;reasons:string[];}
export interface Completion {content:string;model:string;provider:string;mode:RuntimeMode|'cache';inputTokens:number;outputTokens:number;latencyMs:number;costUsd:number;simulated:boolean;}
