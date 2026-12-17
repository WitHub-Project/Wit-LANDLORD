import { render } from 'preact';
import { App } from './app';
import { getState } from './state';
import { applyTheme } from './theme';
import './prototype.css';
import './app.css';

// 描画の前に色を決めて、ちらつきを防ぐ
applyTheme(getState().theme);
// ビルドで入れておいた本文（検索エンジンと最初の表示のため。DEC-019）は、ここで描き直す。
// 端末に保存した入力や「#」の画面が、入れておいた本文と違うことがあるので、合わせこまずに置きかえる。
const root = document.getElementById('app')!;
root.textContent = '';
render(<App />, root);
// 「#」でほかの画面を開いたときに、入れておいた本文を隠していた印を外す（index.html の先頭のスクリプト）
delete document.documentElement.dataset.pre;
