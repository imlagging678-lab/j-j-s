-- === TBO FULL UNLOAD / KILL SWITCH ===
-- End tuşu VEYA doğrudan çalıştır: her şeyi durdurur + GUI'yi kapatır.
getgenv().TBO_FullUnload = function()
	local RS  = game:GetService("RunService")
	local plr = game:GetService("Players").LocalPlayer

	-- 1) tüm bilinen RenderStep tag'lerini unbind et
	for _, t in ipairs({
		"UpdateList","Auto-LockOn","LockOnCam","Doors","Auto-QTE","Parkour-Inf",
		"Anti-Ragdoll","Anti-Counter","Anti-Stun","Auto-Time","Auto-Air","M1-Farm",
		"Inf-Range","Auto-Burst","Auto-SoundBoard","LowHp","Walk-Domain","SpamDash",
		"AntiBuildLag","Auto-YutaFlash","Auto-BlackFlash",
	}) do pcall(function() RS:UnbindFromRenderStep(t) end) end

	-- 2) getgenv flag'lerini kapat (flag'e bakan Heartbeat loop'ları nötrleşir)
	for _, k in ipairs({
		"TBOjjs","Respawnyea","AutoBlock","AutoCounter","autopunish","Stop","ShutUp",
		"LockedOnPlayersOnly","AutoFeint","KnockBackForceE",
		"__TBOP_BFV3_ON","__TBOP_CH_ON","__TBOP_BFV3_SUPPRESS","DOMAIN_CHECK",
	}) do pcall(function() getgenv()[k] = false end) end

	-- 3) takip edilen connection tablolarını disconnect et
	for _, name in ipairs({
		"BLACKFLASHV3","BLACKFLASHV3_CC","BFCHAIN","BFCHAIN_CC","BLACKFLASH","BLACKFLASH_CHARCONN",
		"BLACKFLASHCHAIN","BLACKFLASHCHAIN_CHARCONN","TODOBLACKFLASH","TODOBLACKFLASH_CHARCONN",
		"SHUTUP","SHUTUP_CHARCONN","PERFECTSWAP","PERFECTSWAP_CHARCONN","EARTHQUAKE","EARTHQUAKE_CHARCONN",
		"REVERSALRED","REVERSALRED_CHARCONN","NUEVARIANT","NUEVARIANT_CHARCONN","FROGVARIANT","FROGVARIANT_CHARCONN",
		"WORLDSLASH","WORLDSLASH_CHARCONN","GOJOKILLALL","GOJOKILLALL_CHARCONN","TODOBRING","TODOBRING_CHARCONN",
		"INSTANTRESPAWN","FORCERESET",
	}) do
		local v = _G[name] or getgenv()[name]
		if typeof(v) == "RBXScriptConnection" then pcall(function() v:Disconnect() end)
		elseif type(v) == "table" then
			for _, c in pairs(v) do if typeof(c) == "RBXScriptConnection" then pcall(function() c:Disconnect() end) end end
		end
		_G[name] = nil
	end

	-- 4) body mover'ları + state temizle
	local char = plr.Character
	if char then
		local hum = char:FindFirstChildOfClass("Humanoid")
		if hum then pcall(function() hum.PlatformStand = false end) end
		local hrp = char:FindFirstChild("HumanoidRootPart")
		if hrp then
			for _, c in ipairs(hrp:GetChildren()) do
				if c:IsA("BodyMover") or c:IsA("BodyVelocity") or c:IsA("BodyGyro") or c:IsA("BodyPosition") then
					pcall(function() c:Destroy() end)
				end
			end
		end
	end

	-- 5) GUI'leri yok et (Fluent penceresi + notif)
	for _, root in ipairs({ (gethui and gethui()) or nil, game:GetService("CoreGui") }) do
		if root then
			for _, d in ipairs(root:GetDescendants()) do
				if d:IsA("ScreenGui") and d.Name:sub(1,9) == "FluentLib" then
					pcall(function() d:Destroy() end)
				end
			end
		end
	end
	local pg = plr:FindFirstChild("PlayerGui")
	if pg then
		for _, g in ipairs(pg:GetChildren()) do
			if g.Name == "AkaliNotif" or g.Name == "SpawnTrain" or g.Name == "TrainCountdownGui" then
				pcall(function() g:Destroy() end)
			end
		end
	end

	print("[TBO] fully unloaded")
end

-- End tuşuna bağla
game:GetService("UserInputService").InputBegan:Connect(function(inp, gp)
	if not gp and inp.KeyCode == Enum.KeyCode.End then
		getgenv().TBO_FullUnload()
	end
end)

print("[TBO] kill-switch hazır — End tuşu = tam kapat")
