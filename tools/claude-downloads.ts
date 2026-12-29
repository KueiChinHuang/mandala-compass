// Only for the draft page on Claude, never on the real one. Claude blocks ordinary downloads and has its own way to
// save a file, so this catches the click on each download link and passes the file on.
type Downloads = { save(file: { filename: string; data: Blob }): Promise<unknown> };
type Claude = { use(name: 'downloads'): Promise<Downloads | null> };

const claude = (window as { claude?: Claude }).claude;
const downloads = claude?.use('downloads').catch((): null => null);
const tell = (text: string): void => (document.getElementById('toast') as HTMLElement & { show(text: string, stay: boolean): void }).show(text, true);

// The link holds only an address, so remember which file each address stands for
const files = new Map<string, Blob>();
const createObjectURL = URL.createObjectURL.bind(URL), revokeObjectURL = URL.revokeObjectURL.bind(URL);
URL.createObjectURL = (file: Blob) => {
  const url = createObjectURL(file);
  files.set(url, file);
  return url;
};
URL.revokeObjectURL = url => {
  files.delete(url);
  revokeObjectURL(url);
};

async function save(filename: string, data: Blob): Promise<void> {
  const host = await downloads;
  if (!host) { tell('Files can’t be downloaded in this view. Your words are still here. It should work in a browser where you’re signed in to Claude.'); return; }
  try { await host.save({ filename, data }); } catch (e) {
    const { code } = e as { code?: string };
    if (code === 'declined') tell('That’s okay, nothing was downloaded. Your words are still here.');
    else if (code === 'rate_limited') tell('Another download is still waiting for your answer. Take your time, then try again.');
    else tell('The file couldn’t be downloaded here. Your words are still on this page. A browser on a computer may work better.');
  }
}

if (downloads) document.addEventListener('click', e => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[download]'), file = link && files.get(link.href);
  if (!file) return;
  e.preventDefault();
  void save(link.download, file);
}, true);
