import { render } from 'preact';
import { App } from './app';
import { getState } from './state';
import { applyTheme } from './theme';
import './prototype.css';
import './app.css';

// 描画の前に色を決めて、ちらつきを防ぐ
applyTheme(getState().theme);
render(<App />, document.getElementById('app')!);
