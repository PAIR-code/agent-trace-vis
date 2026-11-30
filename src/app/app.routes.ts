/**
 * @license
 * Copyright 2026 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/**
 * @fileoverview Top-level route definitions for agentic and unstructured trace views.
 */

import {PlatformLocation} from '@angular/common';
import {inject} from '@angular/core';
import {Routes} from '@angular/router';
import {AgenticTracesComponent} from './agentic-traces/agentic-traces';
import {isEmbedLocation, parseUrlUiConfig} from './agentic-traces/url-config';
import {HomeComponent} from './home/home';
import {parseLocationQueryParams} from './shared/url-params';

/**
 * Prevents `HomeComponent` from capturing empty hash routes (`''`) when the
 * app is opened on `/embed?...` or `/?embed=1...` under hash location routing.
 */
export function matchHomeRoute(): boolean {
  const href =
    inject(PlatformLocation, { optional: true })?.href ??
    (typeof window !== 'undefined' ? window.location.href : '');
  if (!href) return true;
  return !parseUrlUiConfig(parseLocationQueryParams(href), isEmbedLocation(href)).embed;
}

export const routes: Routes = [
  { path: '', canMatch: [matchHomeRoute], component: HomeComponent },
  { path: '', component: AgenticTracesComponent },
  { path: 'agentic-traces', component: AgenticTracesComponent },
  { path: 'embed', component: AgenticTracesComponent },
];

