namespace TgMediaSaver.Contracts.Requests;

public class AddCommunityRequest
{
    public string Name { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public string? CustomDownloadPath { get; set; }
}

public class UpdateCommunityRequest
{
    public string Name { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public string? CustomDownloadPath { get; set; }
}
