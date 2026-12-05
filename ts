-- TBO | Jujutsu Shenanigans — Glassmorphism UI Library
-- Based on user's own 1:1 original replica (glass + orbs + reflections, byte-perfect)
-- + TBO-compatible lib API (CreateWindow / AddTab / AddAiTab / tab:* / configs)
-- + button animations (hover tween, press pulse, ripple)
-- No hardcoded tabs or demo controls. Pure shell.

local TweenService     = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local RunService       = game:GetService("RunService")
local CoreGui          = game:GetService("CoreGui")
local Players          = game:GetService("Players")
local HttpService      = game:GetService("HttpService")

local LocalPlayer  = Players.LocalPlayer

local function getParent()
    for _, fn in ipairs({gethui, get_hidden_gui, gethiddengui}) do
        if type(fn) == "function" then
            local ok, h = pcall(fn)
            if ok and typeof(h) == "Instance" then return h end
        end
    end
    return CoreGui:FindFirstChild("RobloxGui") or LocalPlayer:WaitForChild("PlayerGui")
end
local TargetParent = getParent()

local MainFont = Font.new("rbxassetid://12187375716", Enum.FontWeight.Regular, Enum.FontStyle.Normal)

-- Wipe any previous mount by prefix
for _, child in ipairs(TargetParent:GetChildren()) do
    if child.Name:match("^FluentLib_") then
        pcall(function() child:Destroy() end)
    end
end

local GUI_NAME = "FluentLib_" .. tostring(math.random(100000, 999999))

-- === Glass Palette & Transparency ============================================
local Glass = {
    bg             = Color3.fromRGB(16, 16, 21),
    bgLight        = Color3.fromRGB(26, 26, 34),
    sidebar        = Color3.fromRGB(18, 18, 24),
    tab            = Color3.fromRGB(36, 36, 44),
    tabHover       = Color3.fromRGB(44, 44, 54),
    tabActive      = Color3.fromRGB(48, 48, 58),
    row            = Color3.fromRGB(20, 20, 27),
    rowHover       = Color3.fromRGB(28, 28, 36),
    stroke         = Color3.fromRGB(54, 54, 68),
    tabStroke      = Color3.fromRGB(48, 48, 22),
    strokeGlow     = Color3.fromRGB(130, 130, 155),
    specular       = Color3.fromRGB(255, 255, 255),
    accent         = Color3.fromRGB(245, 245, 250),
    accentSoft     = Color3.fromRGB(185, 185, 200),
    aiGlow         = Color3.fromRGB(180, 140, 255),
    toggleOn       = Color3.fromRGB(0, 170, 127),
    toggleOff      = Color3.fromRGB(100, 100, 100),
    winTrans       = 0.30,
    sideTrans      = 0.34,
    tabTrans       = 0.22,
    tabActiveTrans = 0.14,
    rowTrans       = 0.24,
}

-- Easing presets for animations
local E = {
    snap  = TweenInfo.new(0.12, Enum.EasingStyle.Quad,  Enum.EasingDirection.Out),
    hover = TweenInfo.new(0.18, Enum.EasingStyle.Quart, Enum.EasingDirection.Out),
    press = TweenInfo.new(0.10, Enum.EasingStyle.Quad,  Enum.EasingDirection.Out),
    slide = TweenInfo.new(0.22, Enum.EasingStyle.Back,  Enum.EasingDirection.Out),
}

local function tw(obj, props, info)
    local a = TweenService:Create(obj, info or E.hover, props)
    a:Play()
    return a
end

local function addSpecularRim(parent, inset, maxAlpha)
    inset = inset or 10
    maxAlpha = maxAlpha or 0.45
    local rim = Instance.new("Frame")
    rim.Name = "SpecularRim"
    rim.Size = UDim2.new(1, -inset * 2, 0, 1)
    rim.Position = UDim2.fromOffset(inset, 0)
    rim.BackgroundColor3 = Glass.specular
    rim.BackgroundTransparency = maxAlpha
    rim.BorderSizePixel = 0
    rim.ZIndex = parent.ZIndex + 2
    rim.Parent = parent

    local grad = Instance.new("UIGradient")
    grad.Transparency = NumberSequence.new({
        NumberSequenceKeypoint.new(0, 1),
        NumberSequenceKeypoint.new(0.25, 0.25),
        NumberSequenceKeypoint.new(0.5, 0),
        NumberSequenceKeypoint.new(0.75, 0.25),
        NumberSequenceKeypoint.new(1, 1),
    })
    grad.Parent = rim
    return rim, grad
end

-- Click ripple animation
local function rippleClick(btn, x, y)
    task.spawn(function()
        local absPos = btn.AbsolutePosition
        local absSize = btn.AbsoluteSize
        local rx = x and (x - absPos.X) or (absSize.X * 0.5)
        local ry = y and (y - absPos.Y) or (absSize.Y * 0.5)

        local holder = Instance.new("Frame")
        holder.Size = UDim2.fromScale(1, 1)
        holder.BackgroundTransparency = 1
        holder.ClipsDescendants = true
        holder.ZIndex = btn.ZIndex + 1
        holder.Parent = btn
        local hc = Instance.new("UICorner"); hc.CornerRadius = UDim.new(0, 6); hc.Parent = holder

        local circle = Instance.new("Frame")
        circle.Size = UDim2.fromOffset(0, 0)
        circle.Position = UDim2.fromOffset(rx, ry)
        circle.AnchorPoint = Vector2.new(0.5, 0.5)
        circle.BackgroundColor3 = Glass.specular
        circle.BackgroundTransparency = 0.7
        circle.BorderSizePixel = 0
        circle.ZIndex = btn.ZIndex + 2
        circle.Parent = holder
        local cc = Instance.new("UICorner"); cc.CornerRadius = UDim.new(1, 0); cc.Parent = circle

        local maxDim = math.max(absSize.X, absSize.Y) * 2.2
        tw(circle, {Size = UDim2.fromOffset(maxDim, maxDim), BackgroundTransparency = 1},
            TweenInfo.new(0.42, Enum.EasingStyle.Quart, Enum.EasingDirection.Out))
        task.wait(0.45)
        if holder and holder.Parent then holder:Destroy() end
    end)
end

local function keyName(k)
    if not k or k == Enum.KeyCode.Unknown then return "None" end
    local short = {
        LeftShift = "L.Shift", RightShift = "R.Shift",
        LeftControl = "L.Ctrl", RightControl = "R.Ctrl",
        LeftAlt = "L.Alt", RightAlt = "R.Alt",
        Return = "Enter", Backspace = "Backspace",
    }
    return short[k.Name] or k.Name
end

local function sanitize(name)
    if type(name) ~= "string" then return "config" end
    local s = name:gsub("[^%w_%-%. ]", "_"):gsub("%s+", "_")
    if s == "" then s = "config" end
    return s
end

-- ============================================================================
-- Config persistence
-- ============================================================================
-- Config folder — configurable via lib:SetConfigFolder(name)
local CONFIG_DIR = "FluentLib_Configs"
local AUTOLOAD_FILE = CONFIG_DIR .. "/_autoload.txt"
local DEFAULT_CONFIG_NAME = "default.json"
local function rebuildConfigPaths()
    AUTOLOAD_FILE = CONFIG_DIR .. "/_autoload.txt"
end

local hasWrite  = type(writefile) == "function"
local hasRead   = type(readfile)  == "function"
local hasList   = type(listfiles) == "function"
local hasIs     = type(isfile)    == "function"
local hasMkdir  = type(makefolder)== "function"
local hasIsDir  = type(isfolder)  == "function"
local hasDelete = type(delfile)   == "function"

if hasMkdir and hasIsDir then
    pcall(function() if not isfolder(CONFIG_DIR) then makefolder(CONFIG_DIR) end end)
end

local CONFIG_REGISTRY = {}
local function registerBinding(key, getFn, setFn)
    if type(key) ~= "string" or key == "" then return end
    CONFIG_REGISTRY[key] = {get = getFn, set = setFn}
end
local function snapshotConfig()
    local snap = {}
    for k, b in pairs(CONFIG_REGISTRY) do
        local ok, val = pcall(b.get)
        if ok then snap[k] = val end
    end
    return snap
end
local function applyConfig(data)
    if type(data) ~= "table" then return end
    for k, v in pairs(data) do
        local b = CONFIG_REGISTRY[k]
        if b and b.set then pcall(b.set, v) end
    end
end

-- ============================================================================
-- ScreenGui + MainFrame + glass shell (byte-perfect from user's file)
-- ============================================================================
local ScreenGui = Instance.new("ScreenGui")
ScreenGui.Name = GUI_NAME
ScreenGui.ResetOnSpawn = false
ScreenGui.IgnoreGuiInset = false
ScreenGui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
ScreenGui.DisplayOrder = 9999
ScreenGui.Parent = TargetParent

local MainFrame = Instance.new("Frame")
MainFrame.Name = "MainFrame"
MainFrame.Position = UDim2.new(0.5, -325, 0.5, -175)
MainFrame.Size = UDim2.new(0, 650, 0, 350)
MainFrame.AnchorPoint = Vector2.new(0, 0)
MainFrame.BackgroundColor3 = Glass.bg
MainFrame.BackgroundTransparency = Glass.winTrans
MainFrame.BorderSizePixel = 0
MainFrame.ClipsDescendants = false
MainFrame.Visible = false
MainFrame.Parent = ScreenGui

local MainCorner = Instance.new("UICorner")
MainCorner.CornerRadius = UDim.new(0, 12)
MainCorner.Parent = MainFrame

local MainBgGrad = Instance.new("UIGradient")
MainBgGrad.Rotation = 65
MainBgGrad.Color = ColorSequence.new({
    ColorSequenceKeypoint.new(0, Glass.bgLight),
    ColorSequenceKeypoint.new(0.5, Glass.bg),
    ColorSequenceKeypoint.new(1, Color3.fromRGB(14, 14, 19)),
})
MainBgGrad.Parent = MainFrame

local WinStroke = Instance.new("UIStroke")
WinStroke.Color = Glass.specular
WinStroke.Thickness = 1.2
WinStroke.Transparency = 0.32
WinStroke.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
WinStroke.Parent = MainFrame

local WinStrokeGrad = Instance.new("UIGradient")
WinStrokeGrad.Rotation = 45
WinStrokeGrad.Color = ColorSequence.new({
    ColorSequenceKeypoint.new(0, Glass.accent),
    ColorSequenceKeypoint.new(0.35, Glass.strokeGlow),
    ColorSequenceKeypoint.new(0.7, Glass.stroke),
    ColorSequenceKeypoint.new(1, Glass.accentSoft),
})
WinStrokeGrad.Transparency = NumberSequence.new({
    NumberSequenceKeypoint.new(0, 0.05),
    NumberSequenceKeypoint.new(0.35, 0.45),
    NumberSequenceKeypoint.new(0.75, 0.72),
    NumberSequenceKeypoint.new(1, 0.20),
})
WinStrokeGrad.Parent = WinStroke

local _, WinTopRimGrad = addSpecularRim(MainFrame, 16, 0.35)

-- Shadow
local Shadow = Instance.new("Frame")
Shadow.Name = "Shadow"
Shadow.Position = UDim2.new(0.5, 0, 0.5, 0)
Shadow.Size = UDim2.new(1, 24, 1, 24)
Shadow.AnchorPoint = Vector2.new(0.5, 0.5)
Shadow.BackgroundColor3 = Color3.fromRGB(0, 0, 0)
Shadow.BackgroundTransparency = 0.65
Shadow.BorderSizePixel = 0
Shadow.ZIndex = -1
Shadow.Parent = MainFrame

local ShadowCorner = Instance.new("UICorner")
ShadowCorner.CornerRadius = UDim.new(0, 0)
ShadowCorner.Parent = Shadow

-- Glass orbs + parallax sheen (byte-perfect)
local GlassEffectsLayer = Instance.new("Frame")
GlassEffectsLayer.Name = "GlassEffectsLayer"
GlassEffectsLayer.Size = UDim2.fromScale(1, 1)
GlassEffectsLayer.BackgroundTransparency = 1
GlassEffectsLayer.BorderSizePixel = 0
GlassEffectsLayer.ClipsDescendants = true
GlassEffectsLayer.Active = false
GlassEffectsLayer.ZIndex = 1
GlassEffectsLayer.Parent = MainFrame

local GlassEffectsCorner = Instance.new("UICorner")
GlassEffectsCorner.CornerRadius = UDim.new(0, 12)
GlassEffectsCorner.Parent = GlassEffectsLayer

local GlassSheen = Instance.new("Frame")
GlassSheen.Name = "GlassReflectionSheen"
GlassSheen.Size = UDim2.fromScale(1.6, 1.6)
GlassSheen.Position = UDim2.fromScale(-0.3, -0.3)
GlassSheen.BackgroundColor3 = Glass.specular
GlassSheen.BackgroundTransparency = 0.90
GlassSheen.BorderSizePixel = 0
GlassSheen.Active = false
GlassSheen.ZIndex = 1
GlassSheen.Parent = GlassEffectsLayer

local SheenGrad = Instance.new("UIGradient")
SheenGrad.Rotation = 32
SheenGrad.Color = ColorSequence.new(Glass.specular)
SheenGrad.Transparency = NumberSequence.new({
    NumberSequenceKeypoint.new(0, 1),
    NumberSequenceKeypoint.new(0.36, 1),
    NumberSequenceKeypoint.new(0.44, 0.42),
    NumberSequenceKeypoint.new(0.47, 0.12),
    NumberSequenceKeypoint.new(0.50, 0.78),
    NumberSequenceKeypoint.new(0.56, 0.35),
    NumberSequenceKeypoint.new(0.62, 1),
    NumberSequenceKeypoint.new(1, 1),
})
SheenGrad.Parent = GlassSheen

local AmbientOrb1 = Instance.new("Frame")
AmbientOrb1.Name = "AmbientOrb1"
AmbientOrb1.Size = UDim2.fromOffset(240, 240)
AmbientOrb1.Position = UDim2.fromScale(0.18, 0.25)
AmbientOrb1.AnchorPoint = Vector2.new(0.5, 0.5)
AmbientOrb1.BackgroundColor3 = Glass.accent
AmbientOrb1.BackgroundTransparency = 0.92
AmbientOrb1.BorderSizePixel = 0
AmbientOrb1.Active = false
AmbientOrb1.ZIndex = 1
AmbientOrb1.Parent = GlassEffectsLayer

local Orb1Corner = Instance.new("UICorner"); Orb1Corner.CornerRadius = UDim.new(1, 0); Orb1Corner.Parent = AmbientOrb1

local Orb1Grad = Instance.new("UIGradient")
Orb1Grad.Rotation = 45
Orb1Grad.Color = ColorSequence.new({
    ColorSequenceKeypoint.new(0, Glass.specular),
    ColorSequenceKeypoint.new(1, Glass.accentSoft),
})
Orb1Grad.Transparency = NumberSequence.new({
    NumberSequenceKeypoint.new(0, 0.1),
    NumberSequenceKeypoint.new(0.6, 0.35),
    NumberSequenceKeypoint.new(1, 0.8),
})
Orb1Grad.Parent = AmbientOrb1

local AmbientOrb2 = Instance.new("Frame")
AmbientOrb2.Name = "AmbientOrb2"
AmbientOrb2.Size = UDim2.fromOffset(280, 280)
AmbientOrb2.Position = UDim2.fromScale(0.82, 0.78)
AmbientOrb2.AnchorPoint = Vector2.new(0.5, 0.5)
AmbientOrb2.BackgroundColor3 = Glass.accentSoft
AmbientOrb2.BackgroundTransparency = 0.93
AmbientOrb2.BorderSizePixel = 0
AmbientOrb2.Active = false
AmbientOrb2.ZIndex = 1
AmbientOrb2.Parent = GlassEffectsLayer

local Orb2Corner = Instance.new("UICorner"); Orb2Corner.CornerRadius = UDim.new(1, 0); Orb2Corner.Parent = AmbientOrb2

local Orb2Grad = Instance.new("UIGradient")
Orb2Grad.Rotation = -35
Orb2Grad.Color = ColorSequence.new({
    ColorSequenceKeypoint.new(0, Glass.accent),
    ColorSequenceKeypoint.new(1, Color3.fromRGB(110, 145, 255)),
})
Orb2Grad.Transparency = NumberSequence.new({
    NumberSequenceKeypoint.new(0, 0.15),
    NumberSequenceKeypoint.new(0.6, 0.4),
    NumberSequenceKeypoint.new(1, 0.85),
})
Orb2Grad.Parent = AmbientOrb2

-- Title bar
local TitleBar = Instance.new("TextLabel")
TitleBar.Name = "TitleBar"
TitleBar.Position = UDim2.new(0, 0, 0, 0)
TitleBar.Size = UDim2.new(1, 0, 0, 30)
TitleBar.BackgroundTransparency = 1
TitleBar.Text = ""  -- set via lib:SetTitle(...) or lib:CreateWindow(title)
TitleBar.TextColor3 = Color3.fromRGB(255, 255, 255)
TitleBar.TextSize = 22
TitleBar.FontFace = MainFont
TitleBar.TextXAlignment = Enum.TextXAlignment.Left
TitleBar.ZIndex = 2
TitleBar.Parent = MainFrame

local TitlePadding = Instance.new("UIPadding")
TitlePadding.PaddingLeft = UDim.new(0, 10)
TitlePadding.Parent = TitleBar

-- animated minimize + close with hover scale
local function makeTitleIcon(symbol, posX, isClose)
    local b = Instance.new("TextButton")
    b.Position = UDim2.new(1, posX, 0, 0)
    b.Size = UDim2.new(0, 30, 0, 30)
    b.BackgroundTransparency = 1
    b.Text = symbol
    b.TextColor3 = Color3.fromRGB(255, 255, 255)
    b.TextSize = symbol == "-" and 28 or 22
    b.FontFace = MainFont
    b.AutoButtonColor = false
    b.ZIndex = 3
    b.Parent = TitleBar
    local sc = Instance.new("UIScale"); sc.Scale = 1; sc.Parent = b
    b.MouseEnter:Connect(function()
        tw(sc, {Scale = 1.15}, E.slide)
        tw(b, {TextColor3 = isClose and Color3.fromRGB(255, 80, 95) or Glass.accent}, E.snap)
    end)
    b.MouseLeave:Connect(function()
        tw(sc, {Scale = 1}, E.hover)
        tw(b, {TextColor3 = Color3.fromRGB(255, 255, 255)}, E.snap)
    end)
    return b
end

local MinimizeBtn = makeTitleIcon("-", -70, false)
MinimizeBtn.Name = "MinimizeBtn"
local CloseBtn    = makeTitleIcon("X", -40, true)
CloseBtn.Name    = "CloseBtn"

-- Sidebar
local Sidebar = Instance.new("ScrollingFrame")
Sidebar.Name = "Sidebar"
Sidebar.Position = UDim2.new(0, 8, 0, 34)
Sidebar.Size = UDim2.new(0, 122, 1, -42)
Sidebar.BackgroundColor3 = Glass.sidebar
Sidebar.BackgroundTransparency = Glass.sideTrans
Sidebar.BorderSizePixel = 0
Sidebar.ScrollBarThickness = 0
Sidebar.CanvasSize = UDim2.new()
Sidebar.AutomaticCanvasSize = Enum.AutomaticSize.Y
Sidebar.ZIndex = 2
Sidebar.Parent = MainFrame

local SidebarCorner = Instance.new("UICorner")
SidebarCorner.CornerRadius = UDim.new(0, 6)
SidebarCorner.Parent = Sidebar

local SidebarStroke = Instance.new("UIStroke")
SidebarStroke.Color = Glass.specular
SidebarStroke.Thickness = 1
SidebarStroke.Transparency = 0.50
SidebarStroke.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
SidebarStroke.Parent = Sidebar

local SidebarStrokeGrad = Instance.new("UIGradient")
SidebarStrokeGrad.Rotation = 90
SidebarStrokeGrad.Color = ColorSequence.new({
    ColorSequenceKeypoint.new(0, Glass.accentSoft),
    ColorSequenceKeypoint.new(0.5, Glass.stroke),
    ColorSequenceKeypoint.new(1, Glass.strokeGlow),
})
SidebarStrokeGrad.Transparency = NumberSequence.new({
    NumberSequenceKeypoint.new(0, 0.25),
    NumberSequenceKeypoint.new(0.5, 0.65),
    NumberSequenceKeypoint.new(1, 0.35),
})
SidebarStrokeGrad.Parent = SidebarStroke

local SidebarRim = Instance.new("Frame")
SidebarRim.Name = "SidebarSpecularRim"
SidebarRim.Position = UDim2.new(0, 16, 0, 34)
SidebarRim.Size = UDim2.new(0, 106, 0, 1)
SidebarRim.BackgroundColor3 = Glass.specular
SidebarRim.BackgroundTransparency = 0.50
SidebarRim.BorderSizePixel = 0
SidebarRim.ZIndex = 4
SidebarRim.Parent = MainFrame

local SidebarRimGrad = Instance.new("UIGradient")
SidebarRimGrad.Transparency = NumberSequence.new({
    NumberSequenceKeypoint.new(0, 1),
    NumberSequenceKeypoint.new(0.25, 0.25),
    NumberSequenceKeypoint.new(0.5, 0),
    NumberSequenceKeypoint.new(0.75, 0.25),
    NumberSequenceKeypoint.new(1, 1),
})
SidebarRimGrad.Parent = SidebarRim

local SidebarList = Instance.new("UIListLayout")
SidebarList.Padding = UDim.new(0, 8)
SidebarList.SortOrder = Enum.SortOrder.LayoutOrder
SidebarList.Parent = Sidebar

-- Content container
local ContentContainer = Instance.new("Frame")
ContentContainer.Name = "ContentContainer"
ContentContainer.Position = UDim2.new(0, 138, 0, 34)      -- was Y=30 (hugged title bar); 4px gap now
ContentContainer.Size = UDim2.new(1, -146, 1, -42)         -- was -35; 8px bottom breathing room
ContentContainer.BackgroundTransparency = 1
ContentContainer.ClipsDescendants = true                   -- prevent content spilling past window frame
ContentContainer.ZIndex = 2
ContentContainer.Parent = MainFrame

-- ============================================================================
-- Real-time loading screen (hooks every Add* call, debounced auto-close)
-- ============================================================================
local LoadScreen = Instance.new("Frame")
LoadScreen.Name = "LoadScreen"
LoadScreen.Size = UDim2.fromScale(1, 1)
LoadScreen.BackgroundColor3 = Color3.fromRGB(8, 8, 11)
LoadScreen.BackgroundTransparency = 0.15
LoadScreen.BorderSizePixel = 0
LoadScreen.ZIndex = 500
LoadScreen.Visible = false
LoadScreen.Parent = ScreenGui

local LoadCard = Instance.new("Frame")
LoadCard.Size = UDim2.fromOffset(320, 150)
LoadCard.Position = UDim2.fromScale(0.5, 0.5)
LoadCard.AnchorPoint = Vector2.new(0.5, 0.5)
LoadCard.BackgroundColor3 = Glass.bg
LoadCard.BackgroundTransparency = 0.08
LoadCard.BorderSizePixel = 0
LoadCard.ZIndex = 501
LoadCard.Parent = LoadScreen
local lc = Instance.new("UICorner"); lc.CornerRadius = UDim.new(0, 14); lc.Parent = LoadCard

local LoadGrad = Instance.new("UIGradient")
LoadGrad.Rotation = 65
LoadGrad.Color = ColorSequence.new({
    ColorSequenceKeypoint.new(0, Glass.bgLight),
    ColorSequenceKeypoint.new(0.5, Glass.bg),
    ColorSequenceKeypoint.new(1, Color3.fromRGB(14, 14, 19)),
})
LoadGrad.Parent = LoadCard

local LoadStroke = Instance.new("UIStroke")
LoadStroke.Color = Glass.specular
LoadStroke.Thickness = 1.2
LoadStroke.Transparency = 0.35
LoadStroke.Parent = LoadCard

local LoadStrokeGrad = Instance.new("UIGradient")
LoadStrokeGrad.Rotation = 45
LoadStrokeGrad.Color = ColorSequence.new({
    ColorSequenceKeypoint.new(0, Glass.accent),
    ColorSequenceKeypoint.new(0.5, Glass.stroke),
    ColorSequenceKeypoint.new(1, Glass.accentSoft),
})
LoadStrokeGrad.Parent = LoadStroke

addSpecularRim(LoadCard, 14, 0.35)

-- Spinner (rotating ring)
local LoadSpinner = Instance.new("Frame")
LoadSpinner.Size = UDim2.fromOffset(28, 28)
LoadSpinner.Position = UDim2.fromOffset(18, 18)
LoadSpinner.BackgroundTransparency = 1
LoadSpinner.ZIndex = 502
LoadSpinner.Parent = LoadCard
local sc2 = Instance.new("UICorner"); sc2.CornerRadius = UDim.new(1, 0); sc2.Parent = LoadSpinner
local SpinStroke = Instance.new("UIStroke")
SpinStroke.Color = Glass.accent
SpinStroke.Thickness = 2.2
SpinStroke.Transparency = 0.1
SpinStroke.Parent = LoadSpinner
local SpinStrokeGrad = Instance.new("UIGradient")
SpinStrokeGrad.Transparency = NumberSequence.new({
    NumberSequenceKeypoint.new(0, 0),
    NumberSequenceKeypoint.new(0.5, 0.3),
    NumberSequenceKeypoint.new(0.85, 0.9),
    NumberSequenceKeypoint.new(1, 1),
})
SpinStrokeGrad.Parent = SpinStroke

local LoadTitle = Instance.new("TextLabel")
LoadTitle.Size = UDim2.new(1, -70, 0, 20)
LoadTitle.Position = UDim2.fromOffset(56, 18)
LoadTitle.BackgroundTransparency = 1
LoadTitle.Text = "Loading…"
LoadTitle.TextColor3 = Color3.fromRGB(255, 255, 255)
LoadTitle.TextSize = 16
LoadTitle.FontFace = MainFont
LoadTitle.TextXAlignment = Enum.TextXAlignment.Left
LoadTitle.ZIndex = 502
LoadTitle.Parent = LoadCard

local LoadCounter = Instance.new("TextLabel")
LoadCounter.Size = UDim2.new(1, -70, 0, 14)
LoadCounter.Position = UDim2.fromOffset(56, 38)
LoadCounter.BackgroundTransparency = 1
LoadCounter.Text = "0 items"
LoadCounter.TextColor3 = Color3.fromRGB(165, 165, 180)
LoadCounter.TextSize = 11
LoadCounter.FontFace = MainFont
LoadCounter.TextXAlignment = Enum.TextXAlignment.Left
LoadCounter.ZIndex = 502
LoadCounter.Parent = LoadCard

local LoadStatus = Instance.new("TextLabel")
LoadStatus.Size = UDim2.new(1, -36, 0, 16)
LoadStatus.Position = UDim2.fromOffset(18, 70)
LoadStatus.BackgroundTransparency = 1
LoadStatus.Text = "Waiting for first call…"
LoadStatus.TextColor3 = Color3.fromRGB(230, 230, 240)
LoadStatus.TextSize = 12
LoadStatus.FontFace = MainFont
LoadStatus.TextXAlignment = Enum.TextXAlignment.Left
LoadStatus.TextTruncate = Enum.TextTruncate.AtEnd
LoadStatus.ZIndex = 502
LoadStatus.Parent = LoadCard

-- Tab stream (last 3 tabs the loader touched, small chip row)
local LoadChipRow = Instance.new("Frame")
LoadChipRow.Size = UDim2.new(1, -36, 0, 18)
LoadChipRow.Position = UDim2.fromOffset(18, 90)
LoadChipRow.BackgroundTransparency = 1
LoadChipRow.ZIndex = 502
LoadChipRow.Parent = LoadCard
local chipLayout = Instance.new("UIListLayout")
chipLayout.FillDirection = Enum.FillDirection.Horizontal
chipLayout.Padding = UDim.new(0, 5)
chipLayout.SortOrder = Enum.SortOrder.LayoutOrder
chipLayout.Parent = LoadChipRow

-- Progress bar
local LoadBarBg = Instance.new("Frame")
LoadBarBg.Size = UDim2.new(1, -36, 0, 4)
LoadBarBg.Position = UDim2.new(0, 18, 1, -22)
LoadBarBg.BackgroundColor3 = Glass.row
LoadBarBg.BackgroundTransparency = 0.2
LoadBarBg.BorderSizePixel = 0
LoadBarBg.ZIndex = 502
LoadBarBg.Parent = LoadCard
local lbc = Instance.new("UICorner"); lbc.CornerRadius = UDim.new(1, 0); lbc.Parent = LoadBarBg

local LoadBarFill = Instance.new("Frame")
LoadBarFill.Size = UDim2.fromScale(0, 1)
LoadBarFill.BackgroundColor3 = Glass.accent
LoadBarFill.BorderSizePixel = 0
LoadBarFill.ZIndex = 503
LoadBarFill.Parent = LoadBarBg
local lfc = Instance.new("UICorner"); lfc.CornerRadius = UDim.new(1, 0); lfc.Parent = LoadBarFill

-- Loader state
local LOAD = {
    count     = 0,
    tabCount  = 0,
    active    = false,
    currentTab= nil,
    lastCall  = 0,
    debounce  = 0.8,       -- fade out after this many seconds idle
    tabChips  = {},
    spinConn  = nil,
    watchdog  = nil,
}

local function loadMakeChip(label)
    local chip = Instance.new("TextLabel")
    chip.Size = UDim2.fromOffset(math.min(90, 14 + 7 * #label), 18)
    chip.BackgroundColor3 = Glass.tab
    chip.BackgroundTransparency = 0.1
    chip.Text = " " .. label .. " "
    chip.TextColor3 = Color3.fromRGB(230, 230, 240)
    chip.TextSize = 10
    chip.FontFace = MainFont
    chip.TextXAlignment = Enum.TextXAlignment.Center
    chip.TextTruncate = Enum.TextTruncate.AtEnd
    chip.ZIndex = 503
    chip.Parent = LoadChipRow
    local cc2 = Instance.new("UICorner"); cc2.CornerRadius = UDim.new(0, 4); cc2.Parent = chip
    local cs = Instance.new("UIStroke"); cs.Color = Glass.accentSoft; cs.Transparency = 0.5; cs.Parent = chip
    return chip
end

local function loadShowTab(tabName)
    LOAD.tabCount += 1
    LOAD.currentTab = tabName
    local chip = loadMakeChip(tabName)
    table.insert(LOAD.tabChips, chip)
    while #LOAD.tabChips > 4 do
        local old = table.remove(LOAD.tabChips, 1)
        if old and old.Parent then old:Destroy() end
    end
end

local function loadFadeOut()
    if not LOAD.active then return end
    LOAD.active = false
    if LOAD.spinConn then LOAD.spinConn:Disconnect(); LOAD.spinConn = nil end
    LoadTitle.Text = "Ready ✓"
    LoadStatus.Text = string.format("Loaded %d items across %d tabs", LOAD.count, LOAD.tabCount)
    tw(LoadBarFill, {Size = UDim2.fromScale(1, 1)}, E.hover)
    task.delay(0.28, function()
        local ti = TweenInfo.new(0.35, Enum.EasingStyle.Quart, Enum.EasingDirection.Out)
        tw(LoadCard, {BackgroundTransparency = 1}, ti)
        tw(LoadScreen, {BackgroundTransparency = 1}, ti)
        tw(LoadStroke, {Transparency = 1}, ti)
        tw(LoadTitle, {TextTransparency = 1}, ti)
        tw(LoadCounter, {TextTransparency = 1}, ti)
        tw(LoadStatus, {TextTransparency = 1}, ti)
        tw(SpinStroke, {Transparency = 1}, ti)
        tw(LoadBarBg, {BackgroundTransparency = 1}, ti)
        tw(LoadBarFill, {BackgroundTransparency = 1}, ti)
        for _, c in ipairs(LoadChipRow:GetChildren()) do
            if c:IsA("TextLabel") then
                tw(c, {BackgroundTransparency = 1, TextTransparency = 1}, ti)
                for _, s in ipairs(c:GetChildren()) do
                    if s:IsA("UIStroke") then tw(s, {Transparency = 1}, ti) end
                end
            end
        end
        task.delay(0.4, function()
            if LoadScreen and LoadScreen.Parent then LoadScreen.Visible = false end
        end)
    end)
end

local function loadBumpDebounce()
    if LOAD.watchdog then task.cancel(LOAD.watchdog) end
    LOAD.watchdog = task.delay(LOAD.debounce, function()
        if LOAD.active and (tick() - LOAD.lastCall) >= LOAD.debounce then
            loadFadeOut()
        end
    end)
end

local function loadShow()
    if LOAD.active then return end
    LOAD.active = true
    LOAD.count = 0
    LOAD.tabCount = 0
    LOAD.currentTab = nil
    LOAD.lastCall = tick()
    for _, c in ipairs(LOAD.tabChips) do if c and c.Parent then c:Destroy() end end
    LOAD.tabChips = {}
    LoadScreen.Visible = true
    LoadScreen.BackgroundTransparency = 0.15
    LoadCard.BackgroundTransparency = 0.08
    LoadStroke.Transparency = 0.35
    LoadTitle.TextTransparency = 0
    LoadCounter.TextTransparency = 0
    LoadStatus.TextTransparency = 0
    SpinStroke.Transparency = 0.1
    LoadBarBg.BackgroundTransparency = 0.2
    LoadBarFill.BackgroundTransparency = 0
    LoadTitle.Text = "Loading…"
    LoadCounter.Text = "0 items"
    LoadStatus.Text = "Waiting for first call…"
    LoadBarFill.Size = UDim2.fromScale(0, 1)
    -- spinner rotation
    local angle = 0
    LOAD.spinConn = RunService.RenderStepped:Connect(function(dt)
        angle = (angle + dt * 300) % 360
        LoadSpinner.Rotation = angle
        LoadStrokeGrad.Rotation = (angle * 0.5) % 360
    end)
    loadBumpDebounce()
end

-- Called from every Add* and createTab
local function reportLoad(what, tabName)
    if not LOAD.active then return end
    LOAD.count += 1
    LOAD.lastCall = tick()
    LoadCounter.Text = LOAD.count .. " items" .. (LOAD.tabCount > 0 and ("  ·  " .. LOAD.tabCount .. " tabs") or "")
    if tabName and tabName ~= LOAD.currentTab then
        loadShowTab(tabName)
    end
    local prefix = LOAD.currentTab and ("[" .. LOAD.currentTab .. "] ") or ""
    LoadStatus.Text = prefix .. tostring(what)
    -- indeterminate-ish bar: oscillates toward ~85% as items grow
    local progress = math.min(0.85, LOAD.count / 80)
    tw(LoadBarFill, {Size = UDim2.fromScale(progress, 1)}, E.snap)
    loadBumpDebounce()
end

-- ============================================================================
-- Tab factory (user's layout + animations)
-- ============================================================================
local Tabs = {}
local tabLayoutIdx = 0
local activeTab = nil
local _anyKeybindListening = false

local function createTab(tabName, isAi)
    tabLayoutIdx = tabLayoutIdx + 1

    local TabBtn = Instance.new("TextButton")
    TabBtn.Name = tabName .. "_Btn"
    TabBtn.Size = UDim2.new(1, 0, 0, 30)
    TabBtn.BackgroundColor3 = Glass.tab
    TabBtn.BackgroundTransparency = Glass.tabTrans
    TabBtn.Text = "  " .. tabName
    TabBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
    TabBtn.TextSize = 19
    TabBtn.FontFace = MainFont
    TabBtn.TextXAlignment = Enum.TextXAlignment.Center
    TabBtn.AutoButtonColor = false
    TabBtn.LayoutOrder = tabLayoutIdx
    TabBtn.Parent = Sidebar

    local BtnCorner = Instance.new("UICorner")
    BtnCorner.CornerRadius = UDim.new(0, 5)
    BtnCorner.Parent = TabBtn

    local BtnStroke = Instance.new("UIStroke")
    BtnStroke.Color = Glass.tabStroke
    BtnStroke.Thickness = 1
    BtnStroke.Transparency = 0.45
    BtnStroke.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
    BtnStroke.Parent = TabBtn

    addSpecularRim(TabBtn, 6, 0.48)

    -- AI accent dot
    if isAi then
        local dot = Instance.new("Frame")
        dot.Size = UDim2.fromOffset(6, 6)
        dot.Position = UDim2.new(1, -12, 0.5, -3)
        dot.BackgroundColor3 = Glass.aiGlow
        dot.BorderSizePixel = 0
        dot.ZIndex = 5
        dot.Parent = TabBtn
        local dc = Instance.new("UICorner"); dc.CornerRadius = UDim.new(1, 0); dc.Parent = dot
        local ds = Instance.new("UIStroke"); ds.Color = Glass.aiGlow; ds.Thickness = 1; ds.Transparency = 0.3; ds.Parent = dot
    end

    local SelectionBar = Instance.new("Frame")
    SelectionBar.Name = "SelectionBar"
    SelectionBar.Position = UDim2.new(0, 0, 1, -4)
    SelectionBar.Size = UDim2.new(1, 0, 0, 4)
    SelectionBar.BackgroundColor3 = Color3.fromRGB(0, 120, 255)
    SelectionBar.BorderSizePixel = 0
    SelectionBar.Visible = false
    SelectionBar.Parent = TabBtn
    local BarCorner = Instance.new("UICorner"); BarCorner.CornerRadius = UDim.new(0, 2); BarCorner.Parent = SelectionBar

    local Page = Instance.new("ScrollingFrame")
    Page.Name = tabName .. "_Page"
    Page.Size = UDim2.new(1, 0, 1, 0)
    Page.Position = UDim2.fromOffset(0, 0)
    Page.BackgroundTransparency = 1
    Page.BorderSizePixel = 0
    Page.ScrollBarThickness = 3
    Page.ScrollBarImageColor3 = Glass.stroke
    Page.ScrollBarImageTransparency = 0.4
    Page.CanvasSize = UDim2.new()
    Page.CanvasPosition = Vector2.zero
    Page.AutomaticCanvasSize = Enum.AutomaticSize.Y
    Page.ClipsDescendants = true
    Page.Visible = false
    Page.Parent = ContentContainer

    local PagePadding = Instance.new("UIPadding")
    PagePadding.PaddingTop = UDim.new(0, 4)
    PagePadding.PaddingBottom = UDim.new(0, 10)
    PagePadding.PaddingLeft = UDim.new(0, 2)
    PagePadding.PaddingRight = UDim.new(0, 8)
    PagePadding.Parent = Page

    local PageList = Instance.new("UIListLayout")
    PageList.Padding = UDim.new(0, 5)
    PageList.SortOrder = Enum.SortOrder.LayoutOrder
    PageList.Parent = Page

    local SearchBox = Instance.new("TextBox")
    SearchBox.Name = "SearchBox"
    SearchBox.Size = UDim2.new(0.98, 0, 0, 30)
    SearchBox.BackgroundColor3 = Glass.row
    SearchBox.BackgroundTransparency = Glass.rowTrans
    SearchBox.PlaceholderText = "Search..."
    SearchBox.Text = ""
    SearchBox.TextColor3 = Color3.fromRGB(255, 255, 255)
    SearchBox.TextSize = 16
    SearchBox.FontFace = MainFont
    SearchBox.TextXAlignment = Enum.TextXAlignment.Left
    SearchBox.ClearTextOnFocus = false
    SearchBox.LayoutOrder = -9999
    SearchBox.Parent = Page

    local SearchCorner = Instance.new("UICorner"); SearchCorner.CornerRadius = UDim.new(0, 6); SearchCorner.Parent = SearchBox
    local SearchStroke = Instance.new("UIStroke"); SearchStroke.Color = Glass.stroke; SearchStroke.Thickness = 1; SearchStroke.Transparency = 0.55; SearchStroke.Parent = SearchBox
    local SearchPadding = Instance.new("UIPadding"); SearchPadding.PaddingLeft = UDim.new(0, 8); SearchPadding.Parent = SearchBox

    -- Animated search focus
    SearchBox.Focused:Connect(function()
        tw(SearchStroke, {Color = Glass.accent, Transparency = 0.2}, E.snap)
    end)
    SearchBox.FocusLost:Connect(function()
        tw(SearchStroke, {Color = Glass.stroke, Transparency = 0.55}, E.snap)
    end)

    SearchBox:GetPropertyChangedSignal("Text"):Connect(function()
        local query = string.lower(SearchBox.Text)
        for _, child in ipairs(Page:GetChildren()) do
            if child ~= SearchBox and not child:IsA("UIListLayout") and not child:IsA("UIPadding") then
                local nameText = string.lower(child.Name)
                if query == "" or string.find(nameText, query, 1, true) then
                    child.Visible = true
                else
                    child.Visible = false
                end
            end
        end
    end)

    local TabData = {
        Name = tabName, Button = TabBtn, Bar = SelectionBar,
        Page = Page, Stroke = BtnStroke, IsAi = isAi,
    }

    -- Hover + click animations on tab button
    TabBtn.MouseEnter:Connect(function()
        if activeTab ~= TabData then
            tw(TabBtn, {BackgroundColor3 = Glass.tabHover, BackgroundTransparency = Glass.tabTrans - 0.05}, E.snap)
            tw(BtnStroke, {Color = Glass.accentSoft, Transparency = 0.3}, E.snap)
        end
    end)
    TabBtn.MouseLeave:Connect(function()
        if activeTab ~= TabData then
            tw(TabBtn, {BackgroundColor3 = Glass.tab, BackgroundTransparency = Glass.tabTrans}, E.snap)
            tw(BtnStroke, {Color = Glass.tabStroke, Transparency = 0.45}, E.snap)
        end
    end)

    local function selectThis()
        for _, t in ipairs(Tabs) do
            if t ~= TabData then
                tw(t.Button, {BackgroundColor3 = Glass.tab, BackgroundTransparency = Glass.tabTrans}, E.snap)
                tw(t.Stroke, {Color = Glass.tabStroke, Transparency = 0.45}, E.snap)
                t.Page.Visible = false
                t.Bar.Visible = false
            end
        end
        tw(TabBtn, {BackgroundColor3 = Glass.tabActive, BackgroundTransparency = Glass.tabActiveTrans}, E.hover)
        tw(BtnStroke, {Color = Glass.accent, Transparency = 0.25}, E.snap)
        Page.Visible = true
        Page.CanvasPosition = Vector2.zero  -- reset scroll on switch so top is always visible
        SelectionBar.Visible = true
        activeTab = TabData
    end

    TabBtn.MouseButton1Click:Connect(function()
        rippleClick(TabBtn)
        selectThis()
    end)

    table.insert(Tabs, TabData)
    if #Tabs == 1 then selectThis() end
    reportLoad(isAi and ("Tab (AI): " .. tabName) or ("Tab: " .. tabName), tabName)
    return TabData
end

-- ============================================================================
-- Control styling helper (reused byte-perfect)
-- ============================================================================
local function styleGlassRow(inst)
    inst.BackgroundColor3 = Glass.row
    inst.BackgroundTransparency = Glass.rowTrans
    local s = Instance.new("UIStroke")
    s.Color = Glass.stroke
    s.Thickness = 1
    s.Transparency = 0.60
    s.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
    s.Parent = inst
    addSpecularRim(inst, 8, 0.65)
    return s
end

-- ============================================================================
-- Control builders (bound to a page)
-- ============================================================================
local function AddSection(page, text)
    local Lbl = Instance.new("TextLabel")
    Lbl.Name = "SECTION_" .. tostring(text)
    Lbl.Size = UDim2.new(0.98, 0, 0, 22)
    Lbl.BackgroundTransparency = 1
    Lbl.Text = "  " .. tostring(text or "")
    Lbl.TextColor3 = Glass.accentSoft
    Lbl.TextSize = 16
    Lbl.FontFace = MainFont
    Lbl.TextXAlignment = Enum.TextXAlignment.Left
    Lbl.Parent = page

    local bar = Instance.new("Frame")
    bar.Size = UDim2.new(1, -16, 0, 1)
    bar.Position = UDim2.fromOffset(8, 1)
    bar.AnchorPoint = Vector2.new(0, 1)
    bar.Position = UDim2.new(0, 8, 1, -1)
    bar.BackgroundColor3 = Glass.stroke
    bar.BackgroundTransparency = 0.5
    bar.BorderSizePixel = 0
    bar.Parent = Lbl
    return Lbl
end

local function AddToggle(page, text, default, callback)
    callback = callback or function() end
    local Frame = Instance.new("TextButton")
    Frame.Name = text
    Frame.Size = UDim2.new(0.98, 0, 0, 36)
    Frame.Text = ""
    Frame.AutoButtonColor = false
    Frame.Parent = page
    local rowStroke = styleGlassRow(Frame)

    local Corner = Instance.new("UICorner"); Corner.CornerRadius = UDim.new(0, 6); Corner.Parent = Frame

    local Label = Instance.new("TextLabel")
    Label.Size = UDim2.new(1, -60, 1, 0)
    Label.Position = UDim2.new(0, 10, 0, 0)
    Label.BackgroundTransparency = 1
    Label.Text = text
    Label.TextColor3 = Color3.fromRGB(255, 255, 255)
    Label.TextSize = 18
    Label.FontFace = MainFont
    Label.TextXAlignment = Enum.TextXAlignment.Center
    Label.Parent = Frame

    local SwitchFrame = Instance.new("Frame")
    SwitchFrame.Size = UDim2.new(0, 40, 0, 24)
    SwitchFrame.Position = UDim2.new(1, -50, 0.5, -12)
    SwitchFrame.BackgroundColor3 = default and Glass.toggleOn or Glass.toggleOff
    SwitchFrame.BackgroundTransparency = default and 0.05 or 0.3
    SwitchFrame.BorderSizePixel = 0
    SwitchFrame.Parent = Frame
    local SwitchCorner = Instance.new("UICorner"); SwitchCorner.CornerRadius = UDim.new(1, 0); SwitchCorner.Parent = SwitchFrame

    local Knob = Instance.new("Frame")
    Knob.Size = UDim2.new(0, 20, 0, 20)
    Knob.Position = default and UDim2.new(1, -22, 0.5, -10) or UDim2.new(0, 2, 0.5, -10)
    Knob.BackgroundColor3 = Color3.fromRGB(255, 255, 255)
    Knob.BorderSizePixel = 0
    Knob.Parent = SwitchFrame
    local KnobCorner = Instance.new("UICorner"); KnobCorner.CornerRadius = UDim.new(1, 0); KnobCorner.Parent = Knob

    local active = default or false
    local function apply(a, animate)
        active = a and true or false
        local info = animate == false and TweenInfo.new(0) or E.slide
        TweenService:Create(SwitchFrame, info, {
            BackgroundColor3 = active and Glass.toggleOn or Glass.toggleOff,
            BackgroundTransparency = active and 0.05 or 0.3,
        }):Play()
        TweenService:Create(Knob, info, {
            Position = active and UDim2.new(1, -22, 0.5, -10) or UDim2.new(0, 2, 0.5, -10),
        }):Play()
    end

    -- hover tween on the row
    Frame.MouseEnter:Connect(function()
        tw(Frame, {BackgroundColor3 = Glass.rowHover}, E.snap)
        tw(rowStroke, {Color = Glass.accentSoft, Transparency = 0.4}, E.snap)
    end)
    Frame.MouseLeave:Connect(function()
        tw(Frame, {BackgroundColor3 = Glass.row}, E.snap)
        tw(rowStroke, {Color = Glass.stroke, Transparency = 0.6}, E.snap)
    end)

    Frame.MouseButton1Click:Connect(function()
        apply(not active, true)
        pcall(callback, active)
    end)

    registerBinding("Toggle:" .. text,
        function() return active end,
        function(v) apply(v, false); pcall(callback, active) end)

    return Frame
end

local function AddButton(page, text, callback)
    callback = callback or function() end
    local Btn = Instance.new("TextButton")
    Btn.Name = text
    Btn.Size = UDim2.new(0.98, 0, 0, 36)
    Btn.Text = text
    Btn.TextColor3 = Color3.fromRGB(255, 255, 255)
    Btn.TextSize = 18
    Btn.FontFace = MainFont
    Btn.TextXAlignment = Enum.TextXAlignment.Center
    Btn.AutoButtonColor = false
    Btn.ClipsDescendants = true
    Btn.Parent = page
    local rowStroke = styleGlassRow(Btn)

    local Corner = Instance.new("UICorner"); Corner.CornerRadius = UDim.new(0, 5); Corner.Parent = Btn
    local sc = Instance.new("UIScale"); sc.Scale = 1; sc.Parent = Btn

    Btn.MouseEnter:Connect(function()
        tw(Btn, {BackgroundColor3 = Glass.rowHover}, E.snap)
        tw(rowStroke, {Color = Glass.accentSoft, Transparency = 0.35}, E.snap)
    end)
    Btn.MouseLeave:Connect(function()
        tw(Btn, {BackgroundColor3 = Glass.row}, E.snap)
        tw(rowStroke, {Color = Glass.stroke, Transparency = 0.6}, E.snap)
    end)
    Btn.MouseButton1Down:Connect(function()
        tw(sc, {Scale = 0.97}, E.press)
    end)
    Btn.MouseButton1Up:Connect(function()
        tw(sc, {Scale = 1}, E.slide)
    end)
    Btn.MouseButton1Click:Connect(function()
        local m = UserInputService:GetMouseLocation()
        rippleClick(Btn, m.X, m.Y)
        pcall(callback)
    end)
    return Btn
end

local function AddSlider(page, name, min, max, default, callback)
    callback = callback or function() end
    min = min or 0; max = max or 100
    local val = math.clamp(default or min, min, max)

    local Frame = Instance.new("Frame")
    Frame.Name = name
    Frame.Size = UDim2.new(0.98, 0, 0, 50)
    Frame.Parent = page
    local rowStroke = styleGlassRow(Frame)

    local Corner = Instance.new("UICorner"); Corner.CornerRadius = UDim.new(0, 6); Corner.Parent = Frame

    local Label = Instance.new("TextLabel")
    Label.Size = UDim2.new(1, -10, 0, 20)
    Label.Position = UDim2.new(0, 4, 0, 0)
    Label.BackgroundTransparency = 1
    Label.Text = name .. ": " .. tostring(val)
    Label.TextColor3 = Color3.fromRGB(255, 255, 255)
    Label.TextSize = 18
    Label.FontFace = MainFont
    Label.TextXAlignment = Enum.TextXAlignment.Center
    Label.Parent = Frame

    local Track = Instance.new("Frame")
    Track.Size = UDim2.new(1, -20, 0, 10)
    Track.Position = UDim2.new(0, 10, 0, 30)
    Track.BackgroundColor3 = Color3.fromRGB(45, 45, 55)
    Track.BackgroundTransparency = 0.25
    Track.BorderSizePixel = 0
    Track.Parent = Frame
    local TrackCorner = Instance.new("UICorner"); TrackCorner.CornerRadius = UDim.new(1, 0); TrackCorner.Parent = Track

    local Fill = Instance.new("Frame")
    Fill.Size = UDim2.new((val - min) / math.max(max - min, 1), 0, 1, 0)
    Fill.BackgroundColor3 = Glass.toggleOn
    Fill.BorderSizePixel = 0
    Fill.Parent = Track
    local FillCorner = Instance.new("UICorner"); FillCorner.CornerRadius = UDim.new(1, 0); FillCorner.Parent = Fill

    local isDragging = false
    local function updateFromX(x, animate)
        local pos = math.clamp((x - Track.AbsolutePosition.X) / math.max(Track.AbsoluteSize.X, 1), 0, 1)
        val = math.floor(min + (max - min) * pos + 0.5)
        if animate then
            tw(Fill, {Size = UDim2.new(pos, 0, 1, 0)}, E.snap)
        else
            Fill.Size = UDim2.new(pos, 0, 1, 0)
        end
        Label.Text = name .. ": " .. tostring(val)
        pcall(callback, val)
    end

    Frame.MouseEnter:Connect(function()
        tw(Frame, {BackgroundColor3 = Glass.rowHover}, E.snap)
        tw(rowStroke, {Color = Glass.accentSoft, Transparency = 0.4}, E.snap)
    end)
    Frame.MouseLeave:Connect(function()
        tw(Frame, {BackgroundColor3 = Glass.row}, E.snap)
        tw(rowStroke, {Color = Glass.stroke, Transparency = 0.6}, E.snap)
    end)

    Track.InputBegan:Connect(function(input)
        if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
            isDragging = true
            updateFromX(input.Position.X, true)
        end
    end)
    UserInputService.InputChanged:Connect(function(input)
        if isDragging and (input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch) then
            updateFromX(input.Position.X, false)
        end
    end)
    UserInputService.InputEnded:Connect(function(input)
        if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
            isDragging = false
        end
    end)

    registerBinding("Slider:" .. name,
        function() return val end,
        function(v)
            v = tonumber(v) or val
            val = math.clamp(v, min, max)
            local pos = (val - min) / math.max(max - min, 1)
            Fill.Size = UDim2.new(pos, 0, 1, 0)
            Label.Text = name .. ": " .. tostring(val)
            pcall(callback, val)
        end)
    return Frame
end

local function AddTextBox(page, name, placeholder, callback, multiline)
    callback = callback or function() end
    local Frame = Instance.new("Frame")
    Frame.Name = name
    Frame.Size = UDim2.new(0.98, 0, 0, multiline and 78 or 60)
    Frame.Parent = page
    styleGlassRow(Frame)

    local Corner = Instance.new("UICorner"); Corner.CornerRadius = UDim.new(0, 6); Corner.Parent = Frame

    local Label = Instance.new("TextLabel")
    Label.Size = UDim2.new(1, -10, 0, 20)
    Label.Position = UDim2.new(0, 5, 0, 0)
    Label.BackgroundTransparency = 1
    Label.Text = name
    Label.TextColor3 = Color3.fromRGB(255, 255, 255)
    Label.TextSize = 16
    Label.FontFace = MainFont
    Label.TextXAlignment = Enum.TextXAlignment.Center
    Label.Parent = Frame

    local Box = Instance.new("TextBox")
    Box.Size = UDim2.new(1, -10, 0, multiline and 50 or 30)
    Box.Position = UDim2.new(0, 5, 0, 25)
    Box.BackgroundColor3 = Color3.fromRGB(18, 18, 24)
    Box.BackgroundTransparency = 0.28
    Box.PlaceholderText = placeholder or ""
    Box.PlaceholderColor3 = Color3.fromRGB(140, 140, 150)
    Box.Text = ""
    Box.TextColor3 = Color3.fromRGB(255, 255, 255)
    Box.TextSize = 18
    Box.FontFace = MainFont
    Box.TextXAlignment = Enum.TextXAlignment.Center
    Box.TextYAlignment = multiline and Enum.TextYAlignment.Top or Enum.TextYAlignment.Center
    Box.ClearTextOnFocus = false
    Box.MultiLine = multiline and true or false
    Box.Parent = Frame
    local BoxCorner = Instance.new("UICorner"); BoxCorner.CornerRadius = UDim.new(0, 6); BoxCorner.Parent = Box
    local BoxStroke = Instance.new("UIStroke"); BoxStroke.Color = Glass.stroke; BoxStroke.Thickness = 1; BoxStroke.Transparency = 0.6; BoxStroke.Parent = Box

    Box.Focused:Connect(function()
        tw(BoxStroke, {Color = Glass.accent, Transparency = 0.2}, E.snap)
    end)
    Box.FocusLost:Connect(function(enter)
        tw(BoxStroke, {Color = Glass.stroke, Transparency = 0.6}, E.snap)
        pcall(callback, Box.Text, enter)
    end)

    registerBinding("TextBox:" .. name,
        function() return Box.Text end,
        function(v) Box.Text = tostring(v or "") end)
    return Box
end

local function AddKeybind(page, name, defaultKey, callback)
    callback = callback or function() end
    local key = defaultKey or Enum.KeyCode.Unknown

    local Frame = Instance.new("TextButton")
    Frame.Name = name
    Frame.Size = UDim2.new(0.98, 0, 0, 36)
    Frame.Text = ""
    Frame.AutoButtonColor = false
    Frame.Parent = page
    local rowStroke = styleGlassRow(Frame)

    local Corner = Instance.new("UICorner"); Corner.CornerRadius = UDim.new(0, 6); Corner.Parent = Frame

    local Label = Instance.new("TextLabel")
    Label.Size = UDim2.new(1, -100, 1, 0)
    Label.Position = UDim2.new(0, 10, 0, 0)
    Label.BackgroundTransparency = 1
    Label.Text = name
    Label.TextColor3 = Color3.fromRGB(255, 255, 255)
    Label.TextSize = 18
    Label.FontFace = MainFont
    Label.TextXAlignment = Enum.TextXAlignment.Center
    Label.Parent = Frame

    local Pill = Instance.new("TextLabel")
    Pill.Size = UDim2.fromOffset(84, 24)
    Pill.Position = UDim2.new(1, -94, 0.5, -12)
    Pill.BackgroundColor3 = Color3.fromRGB(18, 18, 24)
    Pill.BackgroundTransparency = 0.1
    Pill.Text = "[" .. keyName(key) .. "]"
    Pill.TextColor3 = Color3.fromRGB(230, 230, 230)
    Pill.TextSize = 14
    Pill.FontFace = MainFont
    Pill.Parent = Frame
    local PillCorner = Instance.new("UICorner"); PillCorner.CornerRadius = UDim.new(0, 5); PillCorner.Parent = Pill
    local PillStroke = Instance.new("UIStroke"); PillStroke.Color = Glass.stroke; PillStroke.Thickness = 1; PillStroke.Transparency = 0.5; PillStroke.Parent = Pill

    Frame.MouseEnter:Connect(function()
        tw(Frame, {BackgroundColor3 = Glass.rowHover}, E.snap)
        tw(rowStroke, {Color = Glass.accentSoft, Transparency = 0.4}, E.snap)
    end)
    Frame.MouseLeave:Connect(function()
        tw(Frame, {BackgroundColor3 = Glass.row}, E.snap)
        tw(rowStroke, {Color = Glass.stroke, Transparency = 0.6}, E.snap)
    end)

    local listening = false
    Frame.MouseButton1Click:Connect(function()
        if listening then return end
        listening = true
        _anyKeybindListening = true
        Pill.Text = "[...]"
        tw(Pill, {BackgroundColor3 = Glass.accent, TextColor3 = Glass.bg}, E.snap)
        local conn
        conn = UserInputService.InputBegan:Connect(function(input)
            if input.UserInputType == Enum.UserInputType.Keyboard then
                conn:Disconnect()
                if input.KeyCode ~= Enum.KeyCode.Escape and input.KeyCode ~= Enum.KeyCode.Unknown then
                    key = input.KeyCode
                end
                Pill.Text = "[" .. keyName(key) .. "]"
                tw(Pill, {BackgroundColor3 = Color3.fromRGB(18, 18, 24), TextColor3 = Color3.fromRGB(230, 230, 230)}, E.snap)
                task.delay(0.1, function()
                    listening = false
                    _anyKeybindListening = false
                end)
            end
        end)
    end)

    UserInputService.InputBegan:Connect(function(input, gp)
        if gp or listening or _anyKeybindListening then return end
        if input.UserInputType == Enum.UserInputType.Keyboard and input.KeyCode == key then
            pcall(callback)
        end
    end)

    registerBinding("Keybind:" .. name,
        function() return key.Name end,
        function(v)
            local ok, enum = pcall(function() return Enum.KeyCode[v] end)
            if ok and enum then
                key = enum
                Pill.Text = "[" .. keyName(key) .. "]"
            end
        end)
    return Pill
end

local function AddDropdown(page, name, options, callback, multi, defaultText)
    callback = callback or function() end
    options = options or {}
    multi = multi and true or false

    -- Placeholder text (safe string even if defaultText was a table of initial selections)
    local placeholder = "— select —"
    if type(defaultText) == "string" and defaultText ~= "" then
        placeholder = defaultText
    end

    -- Initial selection
    -- multi: array of chosen option strings (TBO uses table.find on this, so it must be an array)
    -- single: the chosen option string, or ""
    local selected
    if multi then
        selected = {}
        if type(defaultText) == "table" then
            for _, v in ipairs(defaultText) do table.insert(selected, v) end
        end
    else
        selected = (type(defaultText) == "string") and defaultText or ""
    end

    local function hasSel(opt)
        if multi then
            for _, v in ipairs(selected) do if v == opt then return true end end
            return false
        end
        return selected == opt
    end

    local function toggleSel(opt)
        if multi then
            for i, v in ipairs(selected) do
                if v == opt then table.remove(selected, i); return end
            end
            table.insert(selected, opt)
        else
            selected = opt
        end
    end

    local Frame = Instance.new("Frame")
    Frame.Name = name
    Frame.Size = UDim2.new(0.98, 0, 0, 36)
    Frame.Parent = page
    styleGlassRow(Frame)
    local Corner = Instance.new("UICorner"); Corner.CornerRadius = UDim.new(0, 6); Corner.Parent = Frame

    local Label = Instance.new("TextLabel")
    Label.Size = UDim2.new(0, 170, 1, 0)
    Label.Position = UDim2.new(0, 10, 0, 0)
    Label.BackgroundTransparency = 1
    Label.Text = name
    Label.TextColor3 = Color3.fromRGB(255, 255, 255)
    Label.TextSize = 17
    Label.FontFace = MainFont
    Label.TextXAlignment = Enum.TextXAlignment.Left
    Label.Parent = Frame

    local DdBtn = Instance.new("TextButton")
    DdBtn.Size = UDim2.new(0, 180, 0, 26)
    DdBtn.Position = UDim2.new(1, -190, 0.5, -13)
    DdBtn.BackgroundColor3 = Color3.fromRGB(18, 18, 24)
    DdBtn.BackgroundTransparency = 0.1
    DdBtn.Text = ""
    DdBtn.AutoButtonColor = false
    DdBtn.Parent = Frame
    local DdCorner = Instance.new("UICorner"); DdCorner.CornerRadius = UDim.new(0, 5); DdCorner.Parent = DdBtn
    local DdStroke = Instance.new("UIStroke"); DdStroke.Color = Glass.stroke; DdStroke.Thickness = 1; DdStroke.Transparency = 0.5; DdStroke.Parent = DdBtn

    local DdTxt = Instance.new("TextLabel")
    DdTxt.Size = UDim2.new(1, -24, 1, 0)
    DdTxt.Position = UDim2.new(0, 8, 0, 0)
    DdTxt.BackgroundTransparency = 1
    DdTxt.Text = placeholder
    DdTxt.TextColor3 = Color3.fromRGB(220, 220, 220)
    DdTxt.TextSize = 14
    DdTxt.FontFace = MainFont
    DdTxt.TextXAlignment = Enum.TextXAlignment.Left
    DdTxt.TextTruncate = Enum.TextTruncate.AtEnd
    DdTxt.Parent = DdBtn

    local Chev = Instance.new("TextLabel")
    Chev.Size = UDim2.fromOffset(14, 14)
    Chev.Position = UDim2.new(1, -16, 0.5, -7)
    Chev.BackgroundTransparency = 1
    Chev.Text = "v"
    Chev.TextColor3 = Color3.fromRGB(180, 180, 180)
    Chev.TextSize = 12
    Chev.FontFace = MainFont
    Chev.Parent = DdBtn

    DdBtn.MouseEnter:Connect(function() tw(DdStroke, {Color = Glass.accentSoft, Transparency = 0.3}, E.snap) end)
    DdBtn.MouseLeave:Connect(function() tw(DdStroke, {Color = Glass.stroke, Transparency = 0.5}, E.snap) end)

    local open, popup = false, nil
    local function refreshText()
        if multi then
            local n = #selected
            if n == 0 then
                DdTxt.Text = placeholder
            elseif n == 1 then
                DdTxt.Text = tostring(selected[1])
            else
                DdTxt.Text = tostring(n) .. " selected"
            end
        else
            DdTxt.Text = (selected and selected ~= "") and tostring(selected) or placeholder
        end
    end

    local function closePopup()
        if popup then
            local p = popup; popup = nil
            tw(p, {Size = UDim2.fromOffset(p.AbsoluteSize.X, 0), BackgroundTransparency = 1}, E.snap)
            task.delay(0.12, function() if p and p.Parent then p:Destroy() end end)
        end
        tw(Chev, {Rotation = 0}, E.snap)
        open = false
    end

    local function buildPopup()
        if popup then popup:Destroy(); popup = nil end
        popup = Instance.new("Frame")
        local targetH = math.min(#options * 24 + 6, 160)
        popup.Size = UDim2.fromOffset(180, 0)
        popup.BackgroundColor3 = Glass.bg
        popup.BackgroundTransparency = 0.1
        popup.BorderSizePixel = 0
        popup.ZIndex = 100
        popup.Parent = ScreenGui
        local pc = Instance.new("UICorner"); pc.CornerRadius = UDim.new(0, 6); pc.Parent = popup
        local ps = Instance.new("UIStroke"); ps.Color = Glass.stroke; ps.Thickness = 1; ps.Transparency = 0.3; ps.Parent = popup
        addSpecularRim(popup, 6, 0.5)

        local bp = DdBtn.AbsolutePosition; local bs = DdBtn.AbsoluteSize
        popup.Position = UDim2.fromOffset(bp.X, bp.Y + bs.Y + 3)
        tw(popup, {Size = UDim2.fromOffset(180, targetH)}, E.slide)
        tw(Chev, {Rotation = 180}, E.snap)

        local scroll = Instance.new("ScrollingFrame")
        scroll.Size = UDim2.new(1, -4, 1, -4)
        scroll.Position = UDim2.fromOffset(2, 2)
        scroll.BackgroundTransparency = 1
        scroll.BorderSizePixel = 0
        scroll.ScrollBarThickness = 2
        scroll.CanvasSize = UDim2.new()
        scroll.AutomaticCanvasSize = Enum.AutomaticSize.Y
        scroll.ZIndex = 101
        scroll.Parent = popup
        local ll = Instance.new("UIListLayout"); ll.Padding = UDim.new(0, 2); ll.Parent = scroll

        for _, opt in ipairs(options) do
            local isSel = hasSel(opt)
            local optBtn = Instance.new("TextButton")
            optBtn.Size = UDim2.new(1, -4, 0, 22)
            optBtn.BackgroundColor3 = isSel and Glass.toggleOn or Glass.row
            optBtn.BackgroundTransparency = 0.15
            optBtn.Text = "  " .. tostring(opt)
            optBtn.TextColor3 = isSel and Color3.fromRGB(15, 15, 20) or Color3.fromRGB(240, 240, 240)
            optBtn.TextSize = 14
            optBtn.FontFace = MainFont
            optBtn.TextXAlignment = Enum.TextXAlignment.Left
            optBtn.AutoButtonColor = false
            optBtn.ZIndex = 102
            optBtn.Parent = scroll
            local oc = Instance.new("UICorner"); oc.CornerRadius = UDim.new(0, 4); oc.Parent = optBtn

            optBtn.MouseEnter:Connect(function()
                if not isSel then tw(optBtn, {BackgroundColor3 = Glass.rowHover}, E.snap) end
            end)
            optBtn.MouseLeave:Connect(function()
                if not isSel then tw(optBtn, {BackgroundColor3 = Glass.row}, E.snap) end
            end)
            optBtn.MouseButton1Click:Connect(function()
                toggleSel(opt)
                refreshText()
                pcall(callback, selected)
                if multi then buildPopup() else closePopup() end
            end)
        end

        task.delay(0.05, function()
            if not popup then return end
            local conn
            conn = UserInputService.InputBegan:Connect(function(input)
                if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
                    local pt = Vector2.new(input.Position.X, input.Position.Y)
                    local function inside(obj)
                        if not obj or not obj.Parent then return false end
                        local p, s = obj.AbsolutePosition, obj.AbsoluteSize
                        return pt.X >= p.X and pt.X <= p.X + s.X and pt.Y >= p.Y and pt.Y <= p.Y + s.Y
                    end
                    if not (inside(popup) or inside(DdBtn)) then
                        closePopup(); if conn then conn:Disconnect() end
                    end
                end
            end)
        end)
    end

    DdBtn.MouseButton1Click:Connect(function()
        if open then closePopup() else open = true; buildPopup() end
    end)

    local dd = {}
    function dd:Clear() options = {}; if multi then selected = {} else selected = "" end; refreshText(); if open then buildPopup() end end
    function dd:AddOption(opt) table.insert(options, opt); if open then buildPopup() end end
    function dd:RemoveOption(opt)
        for i, v in ipairs(options) do if v == opt then table.remove(options, i); break end end
        if multi then
            for i, v in ipairs(selected) do if v == opt then table.remove(selected, i); break end end
        elseif selected == opt then selected = "" end
        refreshText(); if open then buildPopup() end
    end
    function dd:Set(v)
        if multi then
            selected = {}
            if type(v) == "table" then
                for _, x in ipairs(v) do table.insert(selected, x) end
            elseif type(v) == "string" and v ~= "" then
                table.insert(selected, v)
            end
        else
            selected = (type(v) == "string") and v or ""
        end
        refreshText(); pcall(callback, selected)
    end
    function dd:Get() return selected end
    function dd:Refresh(newOpts) options = newOpts or options; if open then buildPopup() end end

    registerBinding("Dropdown:" .. name,
        function() return selected end,
        function(v) dd:Set(v) end)
    refreshText()

    -- Fire callback immediately with the initial default so consumer globals (e.g. AutoLockOnMethod)
    -- are populated before any code that reads them runs.
    if (multi and #selected > 0) or (not multi and selected ~= "") then
        task.defer(function() pcall(callback, selected) end)
    end

    return dd
end

local function AddLabel(page, text)
    local Frame = Instance.new("Frame")
    Frame.Name = "LABEL_" .. tostring(text):sub(1, 20)
    Frame.Size = UDim2.new(0.98, 0, 0, 28)
    Frame.Parent = page
    styleGlassRow(Frame)
    local Corner = Instance.new("UICorner"); Corner.CornerRadius = UDim.new(0, 6); Corner.Parent = Frame

    local Lbl = Instance.new("TextLabel")
    Lbl.Size = UDim2.new(1, -16, 1, 0)
    Lbl.Position = UDim2.fromOffset(10, 0)
    Lbl.BackgroundTransparency = 1
    Lbl.Text = tostring(text or "")
    Lbl.TextColor3 = Color3.fromRGB(220, 220, 220)
    Lbl.TextSize = 15
    Lbl.FontFace = MainFont
    Lbl.TextXAlignment = Enum.TextXAlignment.Left
    Lbl.Parent = Frame

    local obj = {}
    function obj:SetText(v) Lbl.Text = tostring(v or "") end
    function obj:GetText() return Lbl.Text end
    return obj
end

local function AddTargetTextBox(page)
    _G.targetPlayer = _G.targetPlayer or ""
    local Box = AddTextBox(page, "Target Player", "username or partial", function(v) _G.targetPlayer = v end, false)
    Box.Text = _G.targetPlayer or ""
    Box:GetPropertyChangedSignal("Text"):Connect(function() _G.targetPlayer = Box.Text end)
    return Box
end

local function AddDiscordInvite(page, code)
    code = tostring(code or "")
    local Frame = Instance.new("Frame")
    Frame.Name = "DiscordInvite"
    Frame.Size = UDim2.new(0.98, 0, 0, 60)
    Frame.Parent = page
    styleGlassRow(Frame)
    local Corner = Instance.new("UICorner"); Corner.CornerRadius = UDim.new(0, 6); Corner.Parent = Frame

    local Title = Instance.new("TextLabel")
    Title.Size = UDim2.new(1, -16, 0, 20)
    Title.Position = UDim2.new(0, 12, 0, 6)
    Title.BackgroundTransparency = 1
    Title.Text = "Discord"
    Title.TextColor3 = Color3.fromRGB(255, 255, 255)
    Title.TextSize = 17
    Title.FontFace = MainFont
    Title.TextXAlignment = Enum.TextXAlignment.Left
    Title.Parent = Frame

    local Sub = Instance.new("TextLabel")
    Sub.Size = UDim2.new(1, -120, 0, 16)
    Sub.Position = UDim2.new(0, 12, 0, 28)
    Sub.BackgroundTransparency = 1
    Sub.Text = "discord.gg/" .. code
    Sub.TextColor3 = Color3.fromRGB(180, 180, 190)
    Sub.TextSize = 14
    Sub.FontFace = MainFont
    Sub.TextXAlignment = Enum.TextXAlignment.Left
    Sub.Parent = Frame

    local CopyBtn = Instance.new("TextButton")
    CopyBtn.Size = UDim2.fromOffset(100, 28)
    CopyBtn.Position = UDim2.new(1, -110, 0.5, -14)
    CopyBtn.BackgroundColor3 = Color3.fromRGB(88, 101, 242)
    CopyBtn.BackgroundTransparency = 0.1
    CopyBtn.Text = "Copy Invite"
    CopyBtn.TextColor3 = Color3.fromRGB(255, 255, 255)
    CopyBtn.TextSize = 14
    CopyBtn.FontFace = MainFont
    CopyBtn.AutoButtonColor = false
    CopyBtn.ClipsDescendants = true
    CopyBtn.Parent = Frame
    local CopyCorner = Instance.new("UICorner"); CopyCorner.CornerRadius = UDim.new(0, 5); CopyCorner.Parent = CopyBtn
    local csc = Instance.new("UIScale"); csc.Scale = 1; csc.Parent = CopyBtn

    CopyBtn.MouseEnter:Connect(function() tw(CopyBtn, {BackgroundColor3 = Color3.fromRGB(110, 123, 255)}, E.snap) end)
    CopyBtn.MouseLeave:Connect(function() tw(CopyBtn, {BackgroundColor3 = Color3.fromRGB(88, 101, 242)}, E.snap) end)
    CopyBtn.MouseButton1Down:Connect(function() tw(csc, {Scale = 0.95}, E.press) end)
    CopyBtn.MouseButton1Up:Connect(function() tw(csc, {Scale = 1}, E.slide) end)
    CopyBtn.MouseButton1Click:Connect(function()
        rippleClick(CopyBtn)
        pcall(function() setclipboard("https://discord.gg/" .. code) end)
        CopyBtn.Text = "Copied!"
        task.delay(1.2, function() if CopyBtn and CopyBtn.Parent then CopyBtn.Text = "Copy Invite" end end)
    end)
    return Frame
end

-- ============================================================================
-- Resize handle
-- ============================================================================
local ResizeHandle = Instance.new("ImageButton")
ResizeHandle.Name = "ResizeHandle"
ResizeHandle.Position = UDim2.new(1, -16, 1, -16)
ResizeHandle.Size = UDim2.new(0, 16, 0, 16)
ResizeHandle.BackgroundTransparency = 1
ResizeHandle.Image = "rbxassetid://9052792535"
ResizeHandle.ImageTransparency = 0.3
ResizeHandle.ZIndex = 10
ResizeHandle.Parent = MainFrame

ResizeHandle.MouseEnter:Connect(function() tw(ResizeHandle, {ImageTransparency = 0}, E.snap) end)
ResizeHandle.MouseLeave:Connect(function() tw(ResizeHandle, {ImageTransparency = 0.3}, E.snap) end)

local function clampToScreen()
    -- Free drag — no clamping. Keep only a tiny grip strip visible so window can always be grabbed back.
    local absPos = MainFrame.AbsolutePosition
    local absSize = MainFrame.AbsoluteSize
    local viewport = workspace.CurrentCamera.ViewportSize
    local GRIP = 20  -- px that must remain on-screen so the titlebar is grabbable
    local newX = math.clamp(absPos.X, -(absSize.X - GRIP), viewport.X - GRIP)
    local newY = math.clamp(absPos.Y, 0, viewport.Y - GRIP) -- never above top so title is clickable
    MainFrame.Position = UDim2.new(0, newX, 0, newY)
end

-- Minimize
local isMinimized = false
MinimizeBtn.MouseButton1Click:Connect(function()
    isMinimized = not isMinimized
    if isMinimized then
        Sidebar.Visible = false
        SidebarRim.Visible = false
        ContentContainer.Visible = false
        ResizeHandle.Visible = false
        GlassEffectsLayer.Visible = false
        TweenService:Create(MainFrame, TweenInfo.new(0.2), {Size = UDim2.new(0, 650, 0, 30)}):Play()
    else
        Sidebar.Visible = true
        SidebarRim.Visible = true
        ContentContainer.Visible = true
        ResizeHandle.Visible = true
        GlassEffectsLayer.Visible = true
        TweenService:Create(MainFrame, TweenInfo.new(0.2), {Size = UDim2.new(0, 650, 0, 350)}):Play()
    end
end)

CloseBtn.MouseButton1Click:Connect(function() MainFrame.Visible = false end)

-- Resize
local isResizing = false
local resizeStartPos, resizeStartSize
ResizeHandle.InputBegan:Connect(function(input)
    if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
        isResizing = true
        resizeStartPos = input.Position
        resizeStartSize = MainFrame.Size
    end
end)
UserInputService.InputChanged:Connect(function(input)
    if isResizing and (input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch) then
        local delta = input.Position - resizeStartPos
        local newWidth = math.clamp(resizeStartSize.X.Offset + delta.X, 300, 1200)
        local newHeight = math.clamp(resizeStartSize.Y.Offset + delta.Y, 200, 800)
        MainFrame.Size = UDim2.new(0, newWidth, 0, newHeight)
        clampToScreen()
    end
end)
UserInputService.InputEnded:Connect(function(input)
    if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
        isResizing = false
    end
end)

-- Drag (TitleBar + Shadow)
local isDraggingWindow = false
local dragStart, startPos
Shadow.Active = true
local function beginDrag(input)
    if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
        isDraggingWindow = true
        dragStart = input.Position
        startPos = MainFrame.Position
    end
end
TitleBar.InputBegan:Connect(beginDrag)
Shadow.InputBegan:Connect(beginDrag)
UserInputService.InputChanged:Connect(function(input)
    if isDraggingWindow and (input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch) then
        local delta = input.Position - dragStart
        MainFrame.Position = UDim2.new(startPos.X.Scale, startPos.X.Offset + delta.X, startPos.Y.Scale, startPos.Y.Offset + delta.Y)
        clampToScreen()
    end
end)
UserInputService.InputEnded:Connect(function(input)
    if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
        isDraggingWindow = false
    end
end)

-- UI toggle key (default RightShift, changeable via lib:SetToggleKey)
local TOGGLE_KEY = Enum.KeyCode.RightShift
UserInputService.InputBegan:Connect(function(input, gp)
    if gp or _anyKeybindListening then return end
    if input.UserInputType == Enum.UserInputType.Keyboard and input.KeyCode == TOGGLE_KEY then
        MainFrame.Visible = not MainFrame.Visible
    end
end)

-- ============================================================================
-- Live orbs & glass reflection loop (byte-perfect)
-- ============================================================================
local reflectionClock = 0
RunService.RenderStepped:Connect(function(dt)
    if not MainFrame.Visible then return end
    reflectionClock += dt
    local winPos  = MainFrame.AbsolutePosition
    local winSize = MainFrame.AbsoluteSize
    local curW = math.max(winSize.X, 1)
    local curH = math.max(winSize.Y, 1)

    local mousePos  = UserInputService:GetMouseLocation()
    local winCenter = Vector2.new(winPos.X + curW * 0.5, winPos.Y + curH * 0.5)
    local rel = mousePos - winCenter

    local angleDeg = math.deg(math.atan2(rel.Y, rel.X))
    WinStrokeGrad.Rotation = angleDeg
    SidebarStrokeGrad.Rotation = (angleDeg * 0.6) + 45

    local normX = math.clamp(rel.X / curW, -0.6, 0.6)
    local normY = math.clamp(rel.Y / curH, -0.6, 0.6)
    local idleWave = math.sin(reflectionClock * 0.85) * 0.14

    SheenGrad.Offset = Vector2.new(normX * 0.28 + idleWave, normY * 0.22)
    SheenGrad.Rotation = 30 + (normX * 14)

    local rimShift = math.sin(reflectionClock * 1.4) * 0.22 + (normX * 0.25)
    WinTopRimGrad.Offset  = Vector2.new(rimShift, 0)
    SidebarRimGrad.Offset = Vector2.new(-rimShift * 0.8, 0)

    AmbientOrb1.Position = UDim2.fromScale(
        0.22 + math.sin(reflectionClock * 0.5) * 0.08 - normX * 0.05,
        0.28 + math.cos(reflectionClock * 0.4) * 0.08 - normY * 0.05
    )
    AmbientOrb2.Position = UDim2.fromScale(
        0.78 + math.cos(reflectionClock * 0.45) * 0.08 + normX * 0.05,
        0.74 + math.sin(reflectionClock * 0.55) * 0.08 + normY * 0.05
    )
end)

-- ============================================================================
-- Tab wrapper object (TBO API)
-- ============================================================================
local function wrapTab(tabData)
    local t = {_data = tabData}
    local name = tabData.Name

    -- Every Add* on a tab object counts toward the loader automatically.
    -- First arg (if string) is reported as the item label.
    local function hook(kind, fn)
        return function(self, a, ...)
            local label = (type(a) == "string") and a or kind
            reportLoad(kind .. ": " .. label, name)
            return fn(tabData.Page, a, ...)
        end
    end

    t.AddSection       = hook("Section",   AddSection)
    t.AddToggle        = hook("Toggle",    AddToggle)
    t.AddSlider        = hook("Slider",    AddSlider)
    t.AddButton        = hook("Button",    AddButton)
    t.AddKeybind       = hook("Keybind",   AddKeybind)
    t.AddTextBox       = hook("TextBox",   AddTextBox)
    t.AddDropdown      = hook("Dropdown",  AddDropdown)
    t.AddLabel         = hook("Label",     AddLabel)
    t.AddTargetTextBox = hook("Target",    AddTargetTextBox)
    t.AddDiscordInvite = hook("Discord",   AddDiscordInvite)

    return t
end

-- ============================================================================
-- Lib API (TBO-compatible)
-- ============================================================================
local lib = {}
lib.DEFAULT_CONFIG = DEFAULT_CONFIG_NAME

function lib:CreateWindow(titleOrOpts, subtitleMaybe)
    -- accepts: nil | "title" | ("title","sub") | {Title=..., Subtitle=..., ToggleKey=..., ConfigFolder=...}
    if type(titleOrOpts) == "table" then
        local o = titleOrOpts
        if o.Title    then TitleBar.Text = tostring(o.Title) end
        if o.Subtitle then TitleBar.Text = TitleBar.Text .. " " .. tostring(o.Subtitle) end
        if o.ToggleKey and typeof(o.ToggleKey) == "EnumItem" and o.ToggleKey.EnumType == Enum.KeyCode then
            TOGGLE_KEY = o.ToggleKey
        end
        if o.ConfigFolder and type(o.ConfigFolder) == "string" and o.ConfigFolder ~= "" then
            CONFIG_DIR = o.ConfigFolder; rebuildConfigPaths()
            if hasMkdir and hasIsDir then pcall(function() if not isfolder(CONFIG_DIR) then makefolder(CONFIG_DIR) end end) end
        end
    elseif type(titleOrOpts) == "string" then
        TitleBar.Text = titleOrOpts
        if type(subtitleMaybe) == "string" then TitleBar.Text = TitleBar.Text .. " " .. subtitleMaybe end
    end
    MainFrame.Visible = true
    loadShow()  -- start realtime loading overlay; auto-fades after ~0.8s of no new Add* calls
    return self
end

function lib:FinishLoading()
    -- Optional: consumer can force-close the loader immediately
    loadFadeOut()
end

function lib:SetTitle(text)         TitleBar.Text = tostring(text or "") end
function lib:GetTitle()             return TitleBar.Text end
function lib:SetToggleKey(key)
    if typeof(key) == "EnumItem" and key.EnumType == Enum.KeyCode then TOGGLE_KEY = key end
end
function lib:GetToggleKey()         return TOGGLE_KEY end
function lib:SetConfigFolder(name)
    if type(name) == "string" and name ~= "" then
        CONFIG_DIR = name; rebuildConfigPaths()
        if hasMkdir and hasIsDir then pcall(function() if not isfolder(CONFIG_DIR) then makefolder(CONFIG_DIR) end end) end
    end
end

function lib:AddTab(name)      return wrapTab(createTab(name, false)) end
function lib:AddAiTab(name)    return wrapTab(createTab(name, true))  end

function lib:SanitizeFilename(name) return sanitize(name) end

function lib:GetConfigs()
    local out = {}
    if hasList then
        local ok, items = pcall(listfiles, CONFIG_DIR)
        if ok and type(items) == "table" then
            for _, p in ipairs(items) do
                local n = p:match("([^/\\]+%.json)$")
                if n then table.insert(out, n) end
            end
        end
    end
    return out
end

function lib:SaveConfig(filename)
    if not hasWrite or type(filename) ~= "string" or filename == "" then return false end
    if not filename:find("%.json$") then filename = filename .. ".json" end
    local ok, encoded = pcall(function() return HttpService:JSONEncode(snapshotConfig()) end)
    if not ok then return false end
    local ok2 = pcall(writefile, CONFIG_DIR .. "/" .. filename, encoded)
    return ok2
end

function lib:LoadConfig(filename)
    if not hasRead or type(filename) ~= "string" or filename == "" then return false end
    if not filename:find("%.json$") then filename = filename .. ".json" end
    local ok, raw = pcall(readfile, CONFIG_DIR .. "/" .. filename)
    if not ok or not raw then return false end
    local ok2, data = pcall(function() return HttpService:JSONDecode(raw) end)
    if not ok2 or type(data) ~= "table" then return false end
    applyConfig(data); return true
end

function lib:ImportConfig(jsonString)
    if type(jsonString) ~= "string" or jsonString == "" then return false end
    local ok, data = pcall(function() return HttpService:JSONDecode(jsonString) end)
    if not ok or type(data) ~= "table" then return false end
    applyConfig(data); return true
end

function lib:ExportConfig(filename)
    if not hasRead or type(filename) ~= "string" or filename == "" then return nil end
    if not filename:find("%.json$") then filename = filename .. ".json" end
    local ok, raw = pcall(readfile, CONFIG_DIR .. "/" .. filename)
    if ok and raw then return raw end
    return nil
end

function lib:DeleteConfig(filename)
    if not hasDelete or type(filename) ~= "string" or filename == "" then return false end
    if not filename:find("%.json$") then filename = filename .. ".json" end
    return (pcall(delfile, CONFIG_DIR .. "/" .. filename))
end

function lib:SetAutoloadConfig(filename)
    if not hasWrite or type(filename) ~= "string" or filename == "" then return false end
    return (pcall(writefile, AUTOLOAD_FILE, filename))
end

function lib:GetAutoloadConfig()
    if not hasRead or not hasIs then return nil end
    local ok, exists = pcall(isfile, AUTOLOAD_FILE)
    if not ok or not exists then return nil end
    local ok2, raw = pcall(readfile, AUTOLOAD_FILE)
    if ok2 and raw and raw ~= "" then return raw end
    return nil
end

function lib:DisableAutoload()
    if not hasDelete then return false end
    local ok, exists = pcall(isfile, AUTOLOAD_FILE)
    if ok and exists then pcall(delfile, AUTOLOAD_FILE) end
    return true
end

function lib:ResetConfig() end -- TBO calls this; no stored defaults to restore

function lib:Destroy()
    if ScreenGui and ScreenGui.Parent then ScreenGui:Destroy() end
end

lib.Palette = Glass

return lib
