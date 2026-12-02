"use server";import {apply as submit} from "../candidate/actions";export async function apply(form:FormData){return submit(form)}
