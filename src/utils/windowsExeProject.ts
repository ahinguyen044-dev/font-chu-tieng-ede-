import {
  generateAutoHotkeyV2Script,
  generateJsonMapping,
  type TelexExportPreset,
} from './packageExporters';
import type {ZipEntryInput} from './zipBuilder';

export function generateCSharpImeSource(defaultPreset: TelexExportPreset): string {
  const initialMode = defaultPreset === 'telex-v' ? 'ImeMode.TelexV' : 'ImeMode.TelexEde';

  // Written in strict C# 5 syntax so Windows 10/11 built-in csc.exe (v4.0.30319) compiles it
  // cleanly with zero external SDKs or NuGet packages required.
  return `using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Win32;

namespace KleiEdeIME
{
    public enum ImeMode
    {
        TelexEde = 0,
        TelexV = 1,
        VniEde = 2
    }

    internal static class Program
    {
        private const int WH_KEYBOARD_LL = 13;
        private const int WM_KEYDOWN = 0x0100;
        private const int WM_SYSKEYDOWN = 0x0104;
        private const uint LLKHF_INJECTED = 0x10;
        private const uint INPUT_KEYBOARD = 1;
        private const uint KEYEVENTF_KEYUP = 0x0002;
        private const uint KEYEVENTF_UNICODE = 0x0004;
        private const ushort VK_BACK = 0x08;
        private static readonly IntPtr INJECTED_TAG = new IntPtr(0x4B454445); // "KEDE"

        private const string BREVE = "\\u0306";
        private const string REG_RUN = "Software\\\\Microsoft\\\\Windows\\\\CurrentVersion\\\\Run";
        private const string APP_NAME = "KleiEdeIME";

        private delegate IntPtr LowLevelKeyboardProc(int nCode, IntPtr wParam, IntPtr lParam);
        private static LowLevelKeyboardProc _proc = HookCallback;
        private static IntPtr _hookID = IntPtr.Zero;

        private static bool _enabled = true;
        private static ImeMode _mode = ${initialMode};
        private static string _lastToken = "";

        private static NotifyIcon _trayIcon;
        private static ToolStripMenuItem _toggleItem;
        private static ToolStripMenuItem _telexEdeItem;
        private static ToolStripMenuItem _telexVItem;
        private static ToolStripMenuItem _vniItem;
        private static ToolStripMenuItem _startupItem;

        private static Icon _iconActive;
        private static Icon _iconPaused;

        [STAThread]
        public static void Main()
        {
            bool createdNew;
            using (var mutex = new System.Threading.Mutex(true, "KleiEdeIME_SingleInstance", out createdNew))
            {
                if (!createdNew)
                {
                    MessageBox.Show(
                        "Klei Ede IME dang chay duoi khay he thong (gan dong ho Windows). Nhan F9 de bat/tat.",
                        "Klei Ede IME",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Information
                    );
                    return;
                }

                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);

                _iconActive = CreateBadgeIcon(Color.FromArgb(185, 28, 28), "E");
                _iconPaused = CreateBadgeIcon(Color.FromArgb(100, 116, 139), "A");

                SetupTray();
                _hookID = SetHook(_proc);

                try
                {
                    Application.Run();
                }
                finally
                {
                    UnhookWindowsHookEx(_hookID);
                    if (_trayIcon != null) _trayIcon.Visible = false;
                }
            }
        }

        private static void SetupTray()
        {
            var menu = new ContextMenuStrip();

            _toggleItem = new ToolStripMenuItem("Dang bat tieng E De (F9)", null, delegate { ToggleEnabled(); });
            _toggleItem.Checked = true;

            _telexEdeItem = new ToolStripMenuItem("Telex E De (bb, cc, nn, ex, owq)", null, delegate { SetMode(ImeMode.TelexEde); });
            _telexVItem = new ToolStripMenuItem("Telex Hau to V (bv, cv, nv, ev, owv)", null, delegate { SetMode(ImeMode.TelexV); });
            _vniItem = new ToolStripMenuItem("VNI E De (6 mu, 7 moc, 8 trang, 9 dac biet)", null, delegate { SetMode(ImeMode.VniEde); });

            _startupItem = new ToolStripMenuItem("Tu khoi dong cung Windows", null, delegate { ToggleStartup(); });
            _startupItem.Checked = IsStartupEnabled();

            var exitItem = new ToolStripMenuItem("Thoat", null, delegate { Application.Exit(); });

            menu.Items.Add(_toggleItem);
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add(_telexEdeItem);
            menu.Items.Add(_telexVItem);
            menu.Items.Add(_vniItem);
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add(_startupItem);
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add(exitItem);

            _trayIcon = new NotifyIcon();
            _trayIcon.Icon = _iconActive;
            _trayIcon.ContextMenuStrip = menu;
            _trayIcon.Visible = true;
            _trayIcon.MouseClick += delegate(object sender, MouseEventArgs e)
            {
                if (e.Button == MouseButtons.Left) ToggleEnabled();
            };

            RefreshTrayState();
        }

        private static void SetMode(ImeMode mode)
        {
            _mode = mode;
            _lastToken = "";
            RefreshTrayState();
        }

        private static void ToggleEnabled()
        {
            _enabled = !_enabled;
            _lastToken = "";
            RefreshTrayState();
        }

        private static void RefreshTrayState()
        {
            _toggleItem.Checked = _enabled;
            _toggleItem.Text = _enabled ? "Dang bat tieng E De (F9)" : "Tam dung (F9 de bat lai)";
            _telexEdeItem.Checked = (_mode == ImeMode.TelexEde);
            _telexVItem.Checked = (_mode == ImeMode.TelexV);
            _vniItem.Checked = (_mode == ImeMode.VniEde);
            _trayIcon.Icon = _enabled ? _iconActive : _iconPaused;

            string modeLabel = _mode == ImeMode.TelexEde ? "Telex E De" : (_mode == ImeMode.TelexV ? "Telex V" : "VNI E De");
            _trayIcon.Text = _enabled
                ? string.Format("Klei Ede ({0}) - F9 de tat", modeLabel)
                : "Klei Ede (Tam dung) - F9 de bat";
        }

        private static bool IsStartupEnabled()
        {
            try
            {
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey(REG_RUN, false))
                {
                    return key != null && key.GetValue(APP_NAME) != null;
                }
            }
            catch { return false; }
        }

        private static void ToggleStartup()
        {
            try
            {
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey(REG_RUN, true))
                {
                    if (key == null) return;
                    if (IsStartupEnabled())
                    {
                        key.DeleteValue(APP_NAME, false);
                        _startupItem.Checked = false;
                    }
                    else
                    {
                        key.SetValue(APP_NAME, "\\"" + Application.ExecutablePath + "\\"");
                        _startupItem.Checked = true;
                    }
                }
            }
            catch { }
        }

        private static Icon CreateBadgeIcon(Color bg, string letter)
        {
            using (var bmp = new Bitmap(32, 32))
            using (var g = Graphics.FromImage(bmp))
            using (var brush = new SolidBrush(bg))
            using (var font = new Font("Segoe UI", 16, FontStyle.Bold, GraphicsUnit.Pixel))
            using (var sf = new StringFormat { Alignment = StringAlignment.Center, LineAlignment = StringAlignment.Center })
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                g.FillEllipse(brush, 1, 1, 30, 30);
                g.DrawString(letter, font, Brushes.White, new RectangleF(0, 0, 32, 32), sf);
                IntPtr hIcon = bmp.GetHicon();
                return Icon.FromHandle(hIcon);
            }
        }

        private static IntPtr SetHook(LowLevelKeyboardProc proc)
        {
            using (Process curProcess = Process.GetCurrentProcess())
            using (ProcessModule curModule = curProcess.MainModule)
            {
                return SetWindowsHookEx(WH_KEYBOARD_LL, proc, GetModuleHandle(curModule.ModuleName), 0);
            }
        }

        private static IntPtr HookCallback(int nCode, IntPtr wParam, IntPtr lParam)
        {
            if (nCode >= 0 && (wParam == (IntPtr)WM_KEYDOWN || wParam == (IntPtr)WM_SYSKEYDOWN))
            {
                KBDLLHOOKSTRUCT kbd = (KBDLLHOOKSTRUCT)Marshal.PtrToStructure(lParam, typeof(KBDLLHOOKSTRUCT));

                if ((kbd.flags & LLKHF_INJECTED) != 0 || kbd.dwExtraInfo == INJECTED_TAG)
                {
                    return CallNextHookEx(_hookID, nCode, wParam, lParam);
                }

                Keys key = (Keys)kbd.vkCode;

                if (key == Keys.F9)
                {
                    ToggleEnabled();
                    return (IntPtr)1;
                }

                if (!_enabled)
                {
                    return CallNextHookEx(_hookID, nCode, wParam, lParam);
                }

                bool ctrlDown = (GetAsyncKeyState((int)Keys.ControlKey) & 0x8000) != 0;
                bool altDown = (GetAsyncKeyState((int)Keys.Menu) & 0x8000) != 0;
                bool winDown = (GetAsyncKeyState((int)Keys.LWin) & 0x8000) != 0 || (GetAsyncKeyState((int)Keys.RWin) & 0x8000) != 0;
                if (ctrlDown || altDown || winDown)
                {
                    _lastToken = "";
                    return CallNextHookEx(_hookID, nCode, wParam, lParam);
                }

                if (key == Keys.Back)
                {
                    if (_lastToken.Length == 2 && _lastToken.EndsWith(BREVE))
                    {
                        _lastToken = _lastToken.Substring(0, 1);
                    }
                    else
                    {
                        _lastToken = "";
                    }
                    return CallNextHookEx(_hookID, nCode, wParam, lParam);
                }

                char ch = VkToAsciiChar(kbd.vkCode);
                if (ch == '\\0' || char.IsWhiteSpace(ch) || char.IsControl(ch))
                {
                    _lastToken = "";
                    return CallNextHookEx(_hookID, nCode, wParam, lParam);
                }

                string replacement;
                int backspaces;
                if (TryTransform(_lastToken, ch, out replacement, out backspaces))
                {
                    SendBackspaces(backspaces);
                    SendUnicodeString(replacement);
                    _lastToken = replacement.Length >= 2 && replacement.EndsWith(BREVE)
                        ? replacement
                        : replacement.Substring(replacement.Length - 1);
                    return (IntPtr)1;
                }

                _lastToken = ch.ToString();
            }

            return CallNextHookEx(_hookID, nCode, wParam, lParam);
        }

        private static bool TryTransform(string prev, char keyChar, out string replacement, out int backspaces)
        {
            replacement = null;
            backspaces = 0;
            if (string.IsNullOrEmpty(prev)) return false;

            char lower = char.ToLowerInvariant(keyChar);
            backspaces = prev.Length;

            if (_mode == ImeMode.TelexEde)
            {
                if (lower == 'z')
                {
                    string plain = StripToPlain(prev);
                    if (plain != null) { replacement = plain; return true; }
                    return false;
                }
                if (lower == 'b')
                {
                    if (prev == "b") { replacement = "\\u0180"; return true; }
                    if (prev == "B") { replacement = "\\u0243"; return true; }
                    if (prev == "\\u0180") { replacement = "b" + keyChar; return true; }
                    if (prev == "\\u0243") { replacement = "B" + keyChar; return true; }
                }
                if (lower == 'c')
                {
                    if (prev == "c") { replacement = "\\u010D"; return true; }
                    if (prev == "C") { replacement = "\\u010C"; return true; }
                    if (prev == "\\u010D") { replacement = "c" + keyChar; return true; }
                    if (prev == "\\u010C") { replacement = "C" + keyChar; return true; }
                }
                if (lower == 'd')
                {
                    if (prev == "d") { replacement = "\\u0111"; return true; }
                    if (prev == "D") { replacement = "\\u0110"; return true; }
                    if (prev == "\\u0111") { replacement = "d" + keyChar; return true; }
                    if (prev == "\\u0110") { replacement = "D" + keyChar; return true; }
                }
                if (lower == 'n')
                {
                    if (prev == "n") { replacement = "\\u00F1"; return true; }
                    if (prev == "N") { replacement = "\\u00D1"; return true; }
                    if (prev == "\\u00F1") { replacement = "n" + keyChar; return true; }
                    if (prev == "\\u00D1") { replacement = "N" + keyChar; return true; }
                }
                if (lower == 'a')
                {
                    if (prev == "a") { replacement = "\\u00E2"; return true; }
                    if (prev == "A") { replacement = "\\u00C2"; return true; }
                    if (prev == "\\u00E2") { replacement = "a" + keyChar; return true; }
                    if (prev == "\\u00C2") { replacement = "A" + keyChar; return true; }
                }
                if (lower == 'e')
                {
                    if (prev == "e") { replacement = "\\u00EA"; return true; }
                    if (prev == "E") { replacement = "\\u00CA"; return true; }
                    if (prev == "\\u00EA") { replacement = "e" + keyChar; return true; }
                    if (prev == "\\u00CA") { replacement = "E" + keyChar; return true; }
                }
                if (lower == 'o')
                {
                    if (prev == "o") { replacement = "\\u00F4"; return true; }
                    if (prev == "O") { replacement = "\\u00D4"; return true; }
                    if (prev == "\\u00F4") { replacement = "o" + keyChar; return true; }
                    if (prev == "\\u00D4") { replacement = "O" + keyChar; return true; }
                }
                if (lower == 'w')
                {
                    replacement = MapLookup(prev, new Dictionary<string, string> {
                        {"a", "\\u0103"}, {"A", "\\u0102"},
                        {"e", "\\u0115"}, {"E", "\\u0114"},
                        {"i", "\\u012D"}, {"I", "\\u012C"},
                        {"o", "\\u01A1"}, {"O", "\\u01A0"},
                        {"u", "\\u01B0"}, {"U", "\\u01AF"},
                        {"\\u014F", "\\u01A1" + BREVE}, {"\\u014E", "\\u01A0" + BREVE},
                        {"\\u016D", "\\u01B0" + BREVE}, {"\\u016C", "\\u01AF" + BREVE},
                        {"\\u00EA", "\\u00EA" + BREVE}, {"\\u00CA", "\\u00CA" + BREVE},
                        {"\\u00F4", "\\u00F4" + BREVE}, {"\\u00D4", "\\u00D4" + BREVE}
                    });
                    if (replacement != null) return true;
                }
                if (lower == 'q')
                {
                    replacement = MapLookup(prev, new Dictionary<string, string> {
                        {"o", "\\u014F"}, {"O", "\\u014E"},
                        {"u", "\\u016D"}, {"U", "\\u016C"},
                        {"\\u01A1", "\\u01A1" + BREVE}, {"\\u01A0", "\\u01A0" + BREVE},
                        {"\\u01B0", "\\u01B0" + BREVE}, {"\\u01AF", "\\u01AF" + BREVE},
                        {"\\u00EA", "\\u00EA" + BREVE}, {"\\u00CA", "\\u00CA" + BREVE},
                        {"\\u00F4", "\\u00F4" + BREVE}, {"\\u00D4", "\\u00D4" + BREVE}
                    });
                    if (replacement != null) return true;
                }
                if (lower == 'x')
                {
                    replacement = MapLookup(prev, new Dictionary<string, string> {
                        {"e", "\\u00EA" + BREVE}, {"E", "\\u00CA" + BREVE},
                        {"\\u00EA", "\\u00EA" + BREVE}, {"\\u00CA", "\\u00CA" + BREVE},
                        {"o", "\\u00F4" + BREVE}, {"O", "\\u00D4" + BREVE},
                        {"\\u00F4", "\\u00F4" + BREVE}, {"\\u00D4", "\\u00D4" + BREVE},
                        {"\\u01A1", "\\u01A1" + BREVE}, {"\\u01A0", "\\u01A0" + BREVE},
                        {"\\u01B0", "\\u01B0" + BREVE}, {"\\u01AF", "\\u01AF" + BREVE}
                    });
                    if (replacement != null) return true;
                }
                return false;
            }

            if (_mode == ImeMode.TelexV)
            {
                if (lower == 'z')
                {
                    string plain = StripToPlain(prev);
                    if (plain != null) { replacement = plain; return true; }
                    return false;
                }
                if (lower == 'd' && (prev == "d" || prev == "D")) { replacement = prev == "D" ? "\\u0110" : "\\u0111"; return true; }
                if (lower == 'a' && (prev == "a" || prev == "A")) { replacement = prev == "A" ? "\\u00C2" : "\\u00E2"; return true; }
                if (lower == 'e' && (prev == "e" || prev == "E")) { replacement = prev == "E" ? "\\u00CA" : "\\u00EA"; return true; }
                if (lower == 'o' && (prev == "o" || prev == "O")) { replacement = prev == "O" ? "\\u00D4" : "\\u00F4"; return true; }
                if (lower == 'w')
                {
                    replacement = MapLookup(prev, new Dictionary<string, string> {
                        {"a", "\\u0103"}, {"A", "\\u0102"},
                        {"e", "\\u0115"}, {"E", "\\u0114"},
                        {"i", "\\u012D"}, {"I", "\\u012C"},
                        {"o", "\\u01A1"}, {"O", "\\u01A0"},
                        {"u", "\\u01B0"}, {"U", "\\u01AF"}
                    });
                    if (replacement != null) return true;
                }
                if (lower == 'v')
                {
                    replacement = MapLookup(prev, new Dictionary<string, string> {
                        {"b", "\\u0180"}, {"B", "\\u0243"},
                        {"c", "\\u010D"}, {"C", "\\u010C"},
                        {"d", "\\u0111"}, {"D", "\\u0110"},
                        {"n", "\\u00F1"}, {"N", "\\u00D1"},
                        {"a", "\\u0103"}, {"A", "\\u0102"},
                        {"e", "\\u0115"}, {"E", "\\u0114"},
                        {"i", "\\u012D"}, {"I", "\\u012C"},
                        {"o", "\\u014F"}, {"O", "\\u014E"},
                        {"u", "\\u016D"}, {"U", "\\u016C"},
                        {"\\u00EA", "\\u00EA" + BREVE}, {"\\u00CA", "\\u00CA" + BREVE},
                        {"\\u00F4", "\\u00F4" + BREVE}, {"\\u00D4", "\\u00D4" + BREVE},
                        {"\\u01A1", "\\u01A1" + BREVE}, {"\\u01A0", "\\u01A0" + BREVE},
                        {"\\u01B0", "\\u01B0" + BREVE}, {"\\u01AF", "\\u01AF" + BREVE}
                    });
                    if (replacement != null) return true;
                }
                return false;
            }

            // VNI mode
            if (keyChar == '0')
            {
                string plain = StripToPlain(prev);
                if (plain != null) { replacement = plain; return true; }
                return false;
            }
            if (keyChar == '6')
            {
                replacement = MapLookup(prev, new Dictionary<string, string> {
                    {"a", "\\u00E2"}, {"A", "\\u00C2"},
                    {"e", "\\u00EA"}, {"E", "\\u00CA"},
                    {"o", "\\u00F4"}, {"O", "\\u00D4"},
                    {"\\u0115", "\\u00EA" + BREVE}, {"\\u0114", "\\u00CA" + BREVE},
                    {"\\u014F", "\\u00F4" + BREVE}, {"\\u014E", "\\u00D4" + BREVE}
                });
                if (replacement != null) return true;
            }
            if (keyChar == '7')
            {
                replacement = MapLookup(prev, new Dictionary<string, string> {
                    {"o", "\\u01A1"}, {"O", "\\u01A0"},
                    {"u", "\\u01B0"}, {"U", "\\u01AF"},
                    {"\\u014F", "\\u01A1" + BREVE}, {"\\u014E", "\\u01A0" + BREVE},
                    {"\\u016D", "\\u01B0" + BREVE}, {"\\u016C", "\\u01AF" + BREVE}
                });
                if (replacement != null) return true;
            }
            if (keyChar == '8')
            {
                replacement = MapLookup(prev, new Dictionary<string, string> {
                    {"a", "\\u0103"}, {"A", "\\u0102"},
                    {"e", "\\u0115"}, {"E", "\\u0114"},
                    {"i", "\\u012D"}, {"I", "\\u012C"},
                    {"o", "\\u014F"}, {"O", "\\u014E"},
                    {"u", "\\u016D"}, {"U", "\\u016C"},
                    {"\\u00EA", "\\u00EA" + BREVE}, {"\\u00CA", "\\u00CA" + BREVE},
                    {"\\u00F4", "\\u00F4" + BREVE}, {"\\u00D4", "\\u00D4" + BREVE},
                    {"\\u01A1", "\\u01A1" + BREVE}, {"\\u01A0", "\\u01A0" + BREVE},
                    {"\\u01B0", "\\u01B0" + BREVE}, {"\\u01AF", "\\u01AF" + BREVE}
                });
                if (replacement != null) return true;
            }
            if (keyChar == '9')
            {
                replacement = MapLookup(prev, new Dictionary<string, string> {
                    {"b", "\\u0180"}, {"B", "\\u0243"},
                    {"c", "\\u010D"}, {"C", "\\u010C"},
                    {"d", "\\u0111"}, {"D", "\\u0110"},
                    {"n", "\\u00F1"}, {"N", "\\u00D1"}
                });
                if (replacement != null) return true;
            }

            return false;
        }

        private static string MapLookup(string key, Dictionary<string, string> dict)
        {
            string val;
            return dict.TryGetValue(key, out val) ? val : null;
        }

        private static string StripToPlain(string token)
        {
            return MapLookup(token, new Dictionary<string, string> {
                {"\\u0180", "b"}, {"\\u0243", "B"},
                {"\\u010D", "c"}, {"\\u010C", "C"},
                {"\\u0111", "d"}, {"\\u0110", "D"},
                {"\\u00F1", "n"}, {"\\u00D1", "N"},
                {"\\u0103", "a"}, {"\\u0102", "A"},
                {"\\u00E2", "a"}, {"\\u00C2", "A"},
                {"\\u0115", "e"}, {"\\u0114", "E"},
                {"\\u00EA", "e"}, {"\\u00CA", "E"},
                {"\\u012D", "i"}, {"\\u012C", "I"},
                {"\\u014F", "o"}, {"\\u014E", "O"},
                {"\\u00F4", "o"}, {"\\u00D4", "O"},
                {"\\u01A1", "o"}, {"\\u01A0", "O"},
                {"\\u016D", "u"}, {"\\u016C", "U"},
                {"\\u01B0", "u"}, {"\\u01AF", "U"},
                {"\\u00EA" + BREVE, "e"}, {"\\u00CA" + BREVE, "E"},
                {"\\u00F4" + BREVE, "o"}, {"\\u00D4" + BREVE, "O"},
                {"\\u01A1" + BREVE, "o"}, {"\\u01A0" + BREVE, "O"},
                {"\\u01B0" + BREVE, "u"}, {"\\u01AF" + BREVE, "U"}
            });
        }

        private static char VkToAsciiChar(uint vkCode)
        {
            bool shift = (GetAsyncKeyState(0x10) & 0x8000) != 0;
            bool caps = (GetKeyState(0x14) & 0x0001) != 0;

            if (vkCode >= (uint)Keys.A && vkCode <= (uint)Keys.Z)
            {
                bool upper = shift ^ caps;
                char c = (char)vkCode;
                return upper ? c : char.ToLowerInvariant(c);
            }

            if (vkCode >= (uint)Keys.D0 && vkCode <= (uint)Keys.D9 && !shift)
            {
                return (char)vkCode;
            }

            return '\\0';
        }

        private static void SendBackspaces(int count)
        {
            for (int i = 0; i < count; i++)
            {
                SendVirtualKey(VK_BACK);
            }
        }

        private static void SendVirtualKey(ushort vk)
        {
            INPUT[] inputs = new INPUT[2];
            inputs[0].type = INPUT_KEYBOARD;
            inputs[0].U.ki.wVk = vk;
            inputs[0].U.ki.dwExtraInfo = INJECTED_TAG;

            inputs[1].type = INPUT_KEYBOARD;
            inputs[1].U.ki.wVk = vk;
            inputs[1].U.ki.dwFlags = KEYEVENTF_KEYUP;
            inputs[1].U.ki.dwExtraInfo = INJECTED_TAG;

            SendInput((uint)inputs.Length, inputs, Marshal.SizeOf(typeof(INPUT)));
        }

        private static void SendUnicodeString(string text)
        {
            foreach (char c in text)
            {
                INPUT[] inputs = new INPUT[2];
                inputs[0].type = INPUT_KEYBOARD;
                inputs[0].U.ki.wScan = (ushort)c;
                inputs[0].U.ki.dwFlags = KEYEVENTF_UNICODE;
                inputs[0].U.ki.dwExtraInfo = INJECTED_TAG;

                inputs[1].type = INPUT_KEYBOARD;
                inputs[1].U.ki.wScan = (ushort)c;
                inputs[1].U.ki.dwFlags = KEYEVENTF_UNICODE | KEYEVENTF_KEYUP;
                inputs[1].U.ki.dwExtraInfo = INJECTED_TAG;

                SendInput((uint)inputs.Length, inputs, Marshal.SizeOf(typeof(INPUT)));
            }
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct KBDLLHOOKSTRUCT
        {
            public uint vkCode;
            public uint scanCode;
            public uint flags;
            public uint time;
            public IntPtr dwExtraInfo;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct INPUT
        {
            public uint type;
            public InputUnion U;
        }

        [StructLayout(LayoutKind.Explicit)]
        private struct InputUnion
        {
            [FieldOffset(0)]
            public MOUSEINPUT mi;
            [FieldOffset(0)]
            public KEYBDINPUT ki;
            [FieldOffset(0)]
            public HARDWAREINPUT hi;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct MOUSEINPUT
        {
            public int dx;
            public int dy;
            public uint mouseData;
            public uint dwFlags;
            public uint time;
            public IntPtr dwExtraInfo;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct KEYBDINPUT
        {
            public ushort wVk;
            public ushort wScan;
            public uint dwFlags;
            public uint time;
            public IntPtr dwExtraInfo;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct HARDWAREINPUT
        {
            public uint uMsg;
            public ushort wParamL;
            public ushort wParamH;
        }

        [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
        private static extern IntPtr SetWindowsHookEx(int idHook, LowLevelKeyboardProc lpfn, IntPtr hMod, uint dwThreadId);

        [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
        private static extern bool UnhookWindowsHookEx(IntPtr hhk);

        [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
        private static extern IntPtr CallNextHookEx(IntPtr hhk, int nCode, IntPtr wParam, IntPtr lParam);

        [DllImport("kernel32.dll", CharSet = CharSet.Auto, SetLastError = true)]
        private static extern IntPtr GetModuleHandle(string lpModuleName);

        [DllImport("user32.dll")]
        private static extern short GetAsyncKeyState(int vKey);

        [DllImport("user32.dll")]
        private static extern short GetKeyState(int vKey);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern uint SendInput(uint nInputs, INPUT[] pInputs, int cbSize);
    }
}
`;
}

export function generateBuildExeBatch(): string {
  const lines = [
    '@echo off',
    'chcp 65001 >nul',
    'echo ======================================================',
    'echo   Klei Ede IME - Bien dich thanh ung dung KleiEde.exe',
    'echo ======================================================',
    'set "CSC=%WINDIR%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe"',
    'if not exist "%CSC%" set "CSC=%WINDIR%\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe"',
    'if not exist "%CSC%" (',
    '  echo [LOI] Khong tim thay trinh bien dich .NET Framework 4.x tren Windows.',
    '  pause',
    '  exit /b 1',
    ')',
    '"%CSC%" /nologo /target:winexe /optimize+ /r:System.Windows.Forms.dll /r:System.Drawing.dll /out:KleiEde.exe KleiEdeIME.cs',
    'if errorlevel 1 (',
    '  echo [LOI] Bien dich that bai.',
    '  pause',
    '  exit /b 1',
    ')',
    'echo.',
    'echo [THANH CONG] Da tao file KleiEde.exe ngay trong thu muc nay!',
    'echo Hay tam chuyen UniKey sang che do E roi chay KleiEde.exe.',
    'echo Nhan phim bat ky de mo KleiEde.exe ngay...',
    'pause >nul',
    'start "" "KleiEde.exe"',
  ];
  return lines.join('\r\n');
}

export function generateGitHubActionWorkflow(): string {
  return `name: Build KleiEde.exe

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build-windows-exe:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v4
      - name: Compile KleiEde.exe
        shell: cmd
        run: |
          %WINDIR%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe /nologo /target:winexe /optimize+ /r:System.Windows.Forms.dll /r:System.Drawing.dll /out:KleiEde.exe KleiEdeIME.cs
      - name: Upload KleiEde.exe Artifact
        uses: actions/upload-artifact@v4
        with:
          name: KleiEde-Windows-EXE
          path: KleiEde.exe
`;
}

export function generateReadmeMd(): string {
  return `# Klei Êđê IME — Bộ gõ tiếng Ê Đê mã nguồn mở cho Windows

Phần mềm bộ gõ tiếng Ê Đê (Klei Êđê) mã nguồn mở chạy ở khay hệ thống Windows (tương tự UniKey/EVKey), sử dụng Win32 Low-Level Keyboard Hook (\`WH_KEYBOARD_LL\`) và \`SendInput\` chuẩn Unicode để gõ trực tiếp trong **Microsoft Word, Excel, Google Docs, Chrome, Zalo**.

## Tính năng chính
- Chạy ngầm dưới khay hệ thống Windows, bật/tắt nhanh bằng phím **\`F9\`** hoặc click biểu tượng khay.
- Hỗ trợ đầy đủ **38 chữ cái tiếng Ê Đê** (\`ƀ, č, ñ, đ, ă, â, ĕ, ê, ê̆, ĭ, ŏ, ô, ô̆, ơ, ơ̆, ŭ, ư, ư̆\`).
- Tích hợp sẵn 3 kiểu gõ chuyển đổi ngay ở menu chuột phải:
  - **Telex Ê Đê (Chuẩn EdeKey/TnKey)**: \`bb → ƀ\`, \`cc → č\`, \`nn → ñ\`, \`dd → đ\`, \`ew → ĕ\`, \`iw → ĭ\`, \`oq → ŏ\`, \`uq → ŭ\`, \`ex / eew → ê̆\`, \`ox / oow → ô̆\`, \`owq / owx → ơ̆\`, \`uwq / uwx → ư̆\`, \`z\` gỡ dấu.
  - **Telex Hậu tố V**: \`bv → ƀ\`, \`cv → č\`, \`nv → ñ\`, \`ev → ĕ\`, \`iv → ĭ\`, \`ov → ŏ\`, \`uv → ŭ\`, \`eev → ê̆\`, \`oov → ô̆\`, \`owv → ơ̆\`, \`uwv → ư̆\`.
  - **VNI Ê Đê**: \`6\` (mũ), \`7\` (móc), \`8\` (trăng), \`9\` (\`ƀ, č, đ, ñ\`), \`0\` (gỡ dấu).
- Tùy chọn **Tự khởi động cùng Windows** ngay trong menu chuột phải.

## Cách tạo file \`KleiEde.exe\` trên Windows (Không cần cài thêm công cụ)
Mọi máy Windows 10 / 11 đều có sẵn trình biên dịch C# của .NET Framework 4.x:
1. Giải nén thư mục này ra máy tính.
2. Nháy đúp vào tệp **\`Build-KleiEde-EXE.bat\`**.
3. Sau 2 giây, tệp **\`KleiEde.exe\`** sẽ được tạo ngay trong thư mục.
4. Tạm tắt hoặc chuyển UniKey sang chế độ Tiếng Anh (**E**) rồi mở \`KleiEde.exe\` để sử dụng toàn hệ thống.

## Tự động build qua GitHub Actions
Đẩy thư mục mã nguồn này lên GitHub, vào tab **Actions → Build KleiEde.exe → Run workflow** để tải tệp \`KleiEde.exe\` được build trên máy chủ Windows.
`;
}

export function generateMitLicense(): string {
  return `MIT License

Copyright (c) 2026 Klei Ede Open Source Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;
}

export function buildWindowsOpenSourceZipEntries(preset: TelexExportPreset): ZipEntryInput[] {
  return [
    {path: 'KleiEdeIME.cs', content: generateCSharpImeSource(preset), withBom: true},
    {path: 'Build-KleiEde-EXE.bat', content: generateBuildExeBatch()},
    {path: 'KleiEde.ahk', content: generateAutoHotkeyV2Script(preset), withBom: true},
    {path: 'telex-mapping.json', content: generateJsonMapping(preset)},
    {path: '.github/workflows/build-exe.yml', content: generateGitHubActionWorkflow()},
    {path: 'README.md', content: generateReadmeMd(), withBom: true},
    {path: 'LICENSE', content: generateMitLicense()},
  ];
}
