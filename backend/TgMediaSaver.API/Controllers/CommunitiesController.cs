using Microsoft.AspNetCore.Mvc;
using TgMediaSaver.Contracts.Interfaces;
using TgMediaSaver.Contracts.Models;
using TgMediaSaver.Contracts.Requests;

namespace TgMediaSaver.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CommunitiesController : ControllerBase
{
    private readonly ICommunityRepository _communityRepository;

    public CommunitiesController(ICommunityRepository communityRepository)
    {
        _communityRepository = communityRepository;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var communities = await _communityRepository.GetAllAsync();
        return Ok(communities);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var community = await _communityRepository.GetByIdAsync(id);
        if (community == null) return NotFound();
        return Ok(community);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] AddCommunityRequest request)
    {
        var community = new Community
        {
            Name = request.Name,
            Username = request.Username.TrimStart('@'),
            IsActive = request.IsActive,
            CustomDownloadPath = request.CustomDownloadPath
        };

        var created = await _communityRepository.CreateAsync(community);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, [FromBody] UpdateCommunityRequest request)
    {
        var existing = await _communityRepository.GetByIdAsync(id);
        if (existing == null) return NotFound();

        existing.Name = request.Name;
        existing.Username = request.Username.TrimStart('@');
        existing.IsActive = request.IsActive;
        existing.CustomDownloadPath = request.CustomDownloadPath;

        await _communityRepository.UpdateAsync(existing);
        return Ok(existing);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        var existing = await _communityRepository.GetByIdAsync(id);
        if (existing == null) return NotFound();

        await _communityRepository.DeleteAsync(id);
        return NoContent();
    }

    [HttpPatch("{id}/toggle")]
    public async Task<IActionResult> Toggle(string id)
    {
        var existing = await _communityRepository.GetByIdAsync(id);
        if (existing == null) return NotFound();

        existing.IsActive = !existing.IsActive;
        await _communityRepository.UpdateAsync(existing);
        return Ok(existing);
    }
}
