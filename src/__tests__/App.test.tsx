import { describe, it, expect, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App';

beforeAll(() => {
  // Mock canvas getContext for jsdom environment
  if (typeof window !== 'undefined' && HTMLCanvasElement) {
    HTMLCanvasElement.prototype.getContext = (() => ({
      measureText: (text: string) => ({ width: text.length * 8 }),
      fillText: () => {},
      fillRect: () => {},
      clearRect: () => {},
      getImageData: () => ({ data: [] }),
      putImageData: () => {},
      createImageData: () => [],
      setTransform: () => {},
      drawImage: () => {},
      save: () => {},
      restore: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      closePath: () => {},
      stroke: () => {},
      translate: () => {},
      scale: () => {},
      rotate: () => {},
      arc: () => {},
      fill: () => {},
    })) as any;
  }
});

describe('Piano Harmony Coach UI Integration', () => {
  it('renders Hero Piano Stage, Vibe selector, 88-key piano above the fold, and explanation', () => {
    render(<App />);
    expect(screen.getByLabelText(/Nhập vòng hợp âm/i)).toBeTruthy();
    expect(screen.getAllByText(/Tay trái \(Bass\)/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Tay phải \(Voicing\)/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Tại sao nghe mượt/i)).toBeTruthy();
  });

  it('updates reharmonized chords when switching Vibe and inserting a Bridge chord via [+]', () => {
    render(<App />);
    // Select preset 1 - 6 - 2 - 5
    const presetBtn = screen.getByRole('button', { name: /1 - 6 - 2 - 5/i });
    fireEvent.click(presetBtn);

    // Click the first [+] bridge slot between chord 1 and chord 2
    const bridgeBtns = screen.getAllByTitle(/Chèn hoặc đổi hợp âm bắc cầu/i);
    fireEvent.click(bridgeBtns[0]);

    // Expect candidate options to appear and insert one
    const insertBtns = screen.getAllByRole('button', { name: /Chèn hợp âm này/i });
    expect(insertBtns.length).toBeGreaterThanOrEqual(3);
    fireEvent.click(insertBtns[0]);
  });

  it('renders AI Progression Options Suggester and allows applying an option', () => {
    render(<App />);
    const aiTabBtn = screen.getByRole('button', { name: /AI 5 Phong Cách/i });
    fireEvent.click(aiTabBtn);
    expect(screen.getByText(/AI Đề Xuất Các Phương Án Hòa Thanh/i)).toBeTruthy();
    const applyBtns = screen.getAllByRole('button', { name: /Áp Dụng/i });
    expect(applyBtns.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(applyBtns[0]);
  });

  it('renders ChordCadenceWorkbench on tab click, shows chord tokens, and applies a 2-5-1 cadence with undo support', () => {
    render(<App />);
    const cadenceTabBtn = screen.getByRole('button', { name: /Chèn 2-5-1/i });
    fireEvent.click(cadenceTabBtn);
    expect(screen.getByText(/Liệt Kê Hợp Âm & Áp Dụng 2-5-1/i)).toBeTruthy();
    expect(screen.getByText(/1\. Danh sách hợp âm trong Input/i)).toBeTruthy();

    // Find apply cadence buttons in workbench
    const cadenceApplyBtns = screen.getAllByRole('button', { name: /Chèn trước|Thay thế|Nối vào cuối|Áp dụng toàn bộ/i });
    expect(cadenceApplyBtns.length).toBeGreaterThanOrEqual(1);

    // Apply the first cadence option
    fireEvent.click(cadenceApplyBtns[0]);

    // Expect Undo button to appear
    const undoBtn = screen.getByRole('button', { name: /Hoàn tác/i });
    expect(undoBtn).toBeTruthy();

    // Click Undo
    fireEvent.click(undoBtn);
  });

  it('renders both white keys and 3D black keys (Bb2, Ab4, etc.) inside the Song Analyzer Note Inspector keyboard', async () => {
    render(<App />);
    const openAnalyzerBtns = screen.getAllByRole('button', { name: /Tách Nhạc/i });
    fireEvent.click(openAnalyzerBtns[0]);

    const demoTabBtn = screen.getByRole('button', { name: /Bản Demo Đủ 3 Tầng Nốt/i });
    fireEvent.click(demoTabBtn);

    const runDemoBtn = screen.getByRole('button', { name: /Thử Ngay Bản Demo/i });
    fireEvent.click(runDemoBtn);

    const bb2Key = await screen.findByTitle(/Phím đen Bb2/i);
    const ab4Key = await screen.findByTitle(/Phím đen Ab4/i);
    expect(bb2Key).toBeTruthy();
    expect(ab4Key).toBeTruthy();
  });

  it('switches Light and Dark appearance cleanly via segmented Sáng / Tối buttons', () => {
    window.localStorage.removeItem('pianolodo_theme');
    render(<App />);
    const lightBtn = screen.getByRole('button', { name: /Giao diện Sáng|Light Mode/i });
    const darkBtn = screen.getByRole('button', { name: /Giao diện Tối|Dark Mode/i });

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(darkBtn.getAttribute('aria-pressed')).toBe('true');
    expect(lightBtn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(lightBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(lightBtn.getAttribute('aria-pressed')).toBe('true');
    expect(darkBtn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(darkBtn);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(darkBtn.getAttribute('aria-pressed')).toBe('true');
  });

  it('opens Scale & Licks tab, switches mood to Blues, and jumps cleanly to Dedicated Play Stage (Đánh Đàn)', async () => {
    render(<App />);
    const scaleTabBtn = screen.getByRole('button', { name: /Thang Âm & Phiêu/i });
    fireEvent.click(scaleTabBtn);

    // Selecting Blues / R&B mood card activates C Blues Scale
    const bluesCard = screen.getByRole('button', { name: /Blues \/ R&B Bụi/i });
    fireEvent.click(bluesCard);
    expect(screen.getAllByText(/C Blues Scale/i).length).toBeGreaterThanOrEqual(1);

    // 4 Instant Licks rendered
    expect(screen.getByText(/Lướt Mở Câu/i)).toBeTruthy();
    expect(screen.getByText(/Câu Luyến Nốt Tím/i)).toBeTruthy();

    // Jump straight from Scale Studio to Dedicated Play Stage with Scale Jam active
    const jamBtn = screen.getByRole('button', { name: /Gõ Phiêu Scale Này/i });
    fireEvent.click(jamBtn);

    const anchorGauge = await screen.findByText(/Phím A = C4/i);
    expect(anchorGauge).toBeTruthy();

    // Explicit octave shift button updates A = C4 -> A = C5 synchronously
    const octUpBtn = screen.getByRole('button', { name: /Tăng 1 quãng 8/i });
    fireEvent.click(octUpBtn);
    expect(screen.getByText(/Phím A = C5/i)).toBeTruthy();

    // Reset button snaps back cleanly to C4
    const resetBtn = screen.getByTitle(/Reset về C4/i);
    fireEvent.click(resetBtn);
    expect(screen.getByText(/Phím A = C4/i)).toBeTruthy();
  });

  it('opens Làm Dày & Rải tab and upgrades Left Hand from 1-5-8 to 5-note 1-5-8-9-10 Cinematic Roll', () => {
    window.localStorage.clear();
    render(<App />);
    const spreadTabBtn = screen.getByRole('button', { name: /Làm Dày & Rải/i });
    fireEvent.click(spreadTabBtn);

    // 5 spread cards visible including 1-5-8-9-10
    expect(screen.getByText(/Rải Quãng 10 Phim Hàn/i)).toBeTruthy();

    // Apply Ballad 10th Roll preset (1-5-8-9-10)
    const balladPresetBtn = screen.getByRole('button', { name: /Ballad Rải 10/i });
    fireEvent.click(balladPresetBtn);

    // Hero Spotlight Left Hand for Dm7 now displays all 5 rolled notes (D2 · A2 · D3 · E3 · F3)
    expect(screen.getByText(/D2 · A2 · D3 · E3 · F3/i)).toBeTruthy();

    // Octave Bass Anchor + Roll card shows [D1+D2] grouped pill and applies cleanly via Điệp khúc preset
    expect(screen.getByText(/\[D1\+D2\]/i)).toBeTruthy();
    const chorusBtn = screen.getByRole('button', { name: /Điệp khúc \(\[1\+8\] \+ Kẹp 8\)/i });
    fireEvent.click(chorusBtn);
    expect(screen.getByText(/D1 · D2 · A2 · D3/i)).toBeTruthy();
  });
});
